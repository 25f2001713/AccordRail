package money

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math"
	"strconv"
	"strings"
)

var (
	ErrCurrencyMismatch = errors.New("currency mismatch")
	ErrOverflow         = errors.New("money arithmetic overflow")
	ErrInvalidDecimal   = errors.New("invalid decimal amount")
)

// Money stores an amount in the currency's minor units.
type Money struct {
	amount   int64
	currency Currency
}

// New creates a Money value from an exact number of minor units.
func New(amount int64, currency Currency) (Money, error) {
	if !currency.IsValid() {
		return Money{}, ErrInvalidCurrency
	}
	return Money{amount: amount, currency: currency}, nil
}

// Amount returns the amount in minor units.
func (m Money) Amount() int64 {
	return m.amount
}

// Currency returns the Money value's currency.
func (m Money) Currency() Currency {
	return m.currency
}

// ParseDecimal parses an exact base-10 amount using the currency's exponent.
// It rejects whitespace, a leading plus sign, scientific notation, and excess
// fractional precision.
func ParseDecimal(raw string, currency Currency) (Money, error) {
	if !currency.IsValid() {
		return Money{}, ErrInvalidCurrency
	}
	if raw == "" {
		return Money{}, decimalError(raw)
	}

	negative := raw[0] == '-'
	digits := raw
	if negative {
		digits = raw[1:]
		if digits == "" {
			return Money{}, decimalError(raw)
		}
	}

	whole, fraction, hasDecimal := strings.Cut(digits, ".")
	if whole == "" || !allASCIIDigits(whole) {
		return Money{}, decimalError(raw)
	}
	exponent := int(currency.exponent)
	if hasDecimal && (exponent == 0 || fraction == "" || len(fraction) > exponent || !allASCIIDigits(fraction)) {
		return Money{}, decimalError(raw)
	}

	for len(fraction) < exponent {
		fraction += "0"
	}
	combined := whole + fraction

	limit := uint64(math.MaxInt64)
	if negative {
		limit++
	}
	var magnitude uint64
	for i := 0; i < len(combined); i++ {
		digit := uint64(combined[i] - '0')
		if magnitude > (limit-digit)/10 {
			return Money{}, fmt.Errorf("%w: %q exceeds int64 minor units", ErrOverflow, raw)
		}
		magnitude = magnitude*10 + digit
	}

	var amount int64
	if negative {
		if magnitude == uint64(math.MaxInt64)+1 {
			amount = math.MinInt64
		} else {
			amount = -int64(magnitude)
		}
	} else {
		amount = int64(magnitude)
	}
	return Money{amount: amount, currency: currency}, nil
}

// Add adds two amounts with matching currencies.
func (m Money) Add(other Money) (Money, error) {
	if err := m.checkCurrency(other); err != nil {
		return Money{}, err
	}
	if other.amount > 0 && m.amount > math.MaxInt64-other.amount ||
		other.amount < 0 && m.amount < math.MinInt64-other.amount {
		return Money{}, ErrOverflow
	}
	return Money{amount: m.amount + other.amount, currency: m.currency}, nil
}

// Sub subtracts two amounts with matching currencies.
func (m Money) Sub(other Money) (Money, error) {
	if err := m.checkCurrency(other); err != nil {
		return Money{}, err
	}
	if other.amount < 0 && m.amount > math.MaxInt64+other.amount ||
		other.amount > 0 && m.amount < math.MinInt64+other.amount {
		return Money{}, ErrOverflow
	}
	return Money{amount: m.amount - other.amount, currency: m.currency}, nil
}

// MulInt64 multiplies an amount by an exact integer quantity.
func (m Money) MulInt64(quantity int64) (Money, error) {
	if !m.currency.IsValid() {
		return Money{}, ErrInvalidCurrency
	}
	a, b := m.amount, quantity
	switch {
	case a > 0 && b > 0 && a > math.MaxInt64/b:
		return Money{}, ErrOverflow
	case a > 0 && b < 0 && b < math.MinInt64/a:
		return Money{}, ErrOverflow
	case a < 0 && b > 0 && a < math.MinInt64/b:
		return Money{}, ErrOverflow
	case a < 0 && b < 0 && a < math.MaxInt64/b:
		return Money{}, ErrOverflow
	}
	return Money{amount: a * b, currency: m.currency}, nil
}

// Neg returns the additive inverse of m.
func (m Money) Neg() (Money, error) {
	if !m.currency.IsValid() {
		return Money{}, ErrInvalidCurrency
	}
	if m.amount == math.MinInt64 {
		return Money{}, ErrOverflow
	}
	return Money{amount: -m.amount, currency: m.currency}, nil
}

// Abs returns the non-negative magnitude of m.
func (m Money) Abs() (Money, error) {
	if !m.currency.IsValid() {
		return Money{}, ErrInvalidCurrency
	}
	if m.amount == math.MinInt64 {
		return Money{}, ErrOverflow
	}
	if m.amount < 0 {
		return Money{amount: -m.amount, currency: m.currency}, nil
	}
	return m, nil
}

func (m Money) IsZero() bool {
	return m.amount == 0
}

func (m Money) IsNegative() bool {
	return m.amount < 0
}

// Cmp compares two amounts with matching currencies.
func (m Money) Cmp(other Money) (int, error) {
	if err := m.checkCurrency(other); err != nil {
		return 0, err
	}
	switch {
	case m.amount < other.amount:
		return -1, nil
	case m.amount > other.amount:
		return 1, nil
	default:
		return 0, nil
	}
}

// String formats the amount as a fixed-precision decimal without a currency
// symbol. JSON carries the currency separately.
func (m Money) String() string {
	exponent := int(m.currency.exponent)
	magnitude := uint64(m.amount)
	negative := m.amount < 0
	if negative {
		magnitude = uint64(-(m.amount + 1)) + 1
	}

	digits := strconv.FormatUint(magnitude, 10)
	if exponent == 0 {
		if negative {
			return "-" + digits
		}
		return digits
	}
	if len(digits) <= exponent {
		digits = strings.Repeat("0", exponent+1-len(digits)) + digits
	}
	point := len(digits) - exponent
	formatted := digits[:point] + "." + digits[point:]
	if negative {
		return "-" + formatted
	}
	return formatted
}

// MarshalJSON encodes the exact decimal as a string, never as a JSON number.
func (m Money) MarshalJSON() ([]byte, error) {
	if !m.currency.IsValid() {
		return nil, ErrInvalidCurrency
	}
	return json.Marshal(struct {
		Amount   string `json:"amount"`
		Currency string `json:"currency"`
	}{Amount: m.String(), Currency: m.currency.Code()})
}

// UnmarshalJSON accepts the exact string representation emitted by MarshalJSON.
func (m *Money) UnmarshalJSON(data []byte) error {
	if m == nil {
		return errors.New("cannot unmarshal Money into nil receiver")
	}
	decoder := json.NewDecoder(bytes.NewReader(data))
	decoder.DisallowUnknownFields()
	var value struct {
		Amount   *string `json:"amount"`
		Currency *string `json:"currency"`
	}
	if err := decoder.Decode(&value); err != nil {
		return fmt.Errorf("decode Money JSON: %w", err)
	}
	if value.Amount == nil || value.Currency == nil {
		return errors.New("Money JSON requires string amount and currency")
	}
	if err := decoder.Decode(new(any)); !errors.Is(err, io.EOF) {
		if err == nil {
			return errors.New("Money JSON must contain a single object")
		}
		return fmt.Errorf("decode Money JSON: %w", err)
	}

	currency, err := ParseCurrency(*value.Currency)
	if err != nil {
		return err
	}
	parsed, err := ParseDecimal(*value.Amount, currency)
	if err != nil {
		return err
	}
	*m = parsed
	return nil
}

func (m Money) checkCurrency(other Money) error {
	if !m.currency.IsValid() || !other.currency.IsValid() {
		return ErrInvalidCurrency
	}
	if m.currency != other.currency {
		return fmt.Errorf("%w: %s and %s", ErrCurrencyMismatch, m.currency.Code(), other.currency.Code())
	}
	return nil
}

func allASCIIDigits(value string) bool {
	for i := 0; i < len(value); i++ {
		if value[i] < '0' || value[i] > '9' {
			return false
		}
	}
	return true
}

func decimalError(raw string) error {
	return fmt.Errorf("%w: %q", ErrInvalidDecimal, raw)
}
