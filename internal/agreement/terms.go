package agreement

import (
	"errors"
	"fmt"
	"strings"
	"time"
)

var (
	// ErrInvalidTerms indicates incomplete or inconsistent commercial terms.
	ErrInvalidTerms = errors.New("invalid agreement terms")
	// ErrInvalidCurrency indicates a currency code that is not three uppercase ASCII letters.
	ErrInvalidCurrency = errors.New("invalid currency code")
)

// UnitPrice is a temporary package-local exact minor-unit value. It stores an
// already-scaled integer amount and can be unified with platform/money once
// that package is available on the main branch.
type UnitPrice struct {
	amountMinor  int64
	currencyCode string
}

// NewUnitPrice creates an exact minor-unit price with an explicit currency code.
func NewUnitPrice(amountMinor int64, currencyCode string) (UnitPrice, error) {
	currencyCode = strings.TrimSpace(currencyCode)
	if !validCurrencyCode(currencyCode) {
		return UnitPrice{}, fmt.Errorf("%w: %q", ErrInvalidCurrency, currencyCode)
	}
	return UnitPrice{amountMinor: amountMinor, currencyCode: currencyCode}, nil
}

// AmountMinor returns the exact signed amount in minor units.
func (p UnitPrice) AmountMinor() int64 {
	return p.amountMinor
}

// CurrencyCode returns the explicit currency code associated with the price.
func (p UnitPrice) CurrencyCode() string {
	return p.currencyCode
}

func (p UnitPrice) valid() bool {
	return validCurrencyCode(p.currencyCode)
}

func validCurrencyCode(code string) bool {
	if len(code) != 3 {
		return false
	}
	for i := 0; i < len(code); i++ {
		if code[i] < 'A' || code[i] > 'Z' {
			return false
		}
	}
	return true
}

// LineItem describes one priced product or service in the agreement.
type LineItem struct {
	description      string
	quantity         int64
	unitPrice        UnitPrice
	deliveryDeadline time.Time
}

// NewLineItem validates and creates a commercial line item.
func NewLineItem(description string, quantity int64, unitPrice UnitPrice, deliveryDeadline time.Time) (LineItem, error) {
	description = strings.TrimSpace(description)
	if !unitPrice.valid() {
		return LineItem{}, ErrInvalidCurrency
	}
	if description == "" || quantity <= 0 {
		return LineItem{}, ErrInvalidTerms
	}
	if !deliveryDeadline.IsZero() {
		deliveryDeadline = deliveryDeadline.UTC()
	}
	return LineItem{
		description:      description,
		quantity:         quantity,
		unitPrice:        unitPrice,
		deliveryDeadline: deliveryDeadline,
	}, nil
}

// Description returns the line item's trimmed description.
func (i LineItem) Description() string {
	return i.description
}

// Quantity returns the exact integer quantity.
func (i LineItem) Quantity() int64 {
	return i.quantity
}

// UnitPrice returns the line item's immutable exact price.
func (i LineItem) UnitPrice() UnitPrice {
	return i.unitPrice
}

// DeliveryDeadline returns the deadline normalized to UTC, or the zero time when unset.
func (i LineItem) DeliveryDeadline() time.Time {
	return i.deliveryDeadline
}

func (i LineItem) valid(currencyCode string) bool {
	return strings.TrimSpace(i.description) != "" &&
		i.quantity > 0 &&
		i.unitPrice.valid() &&
		i.unitPrice.currencyCode == currencyCode &&
		(i.deliveryDeadline.IsZero() || i.deliveryDeadline.Location() == time.UTC)
}

// Terms is an immutable structured snapshot of an agreement's commercial terms.
type Terms struct {
	currencyCode       string
	lineItems          []LineItem
	acceptanceCriteria string
	paymentTermDays    int64
}

// NewTerms validates and creates a defensively copied terms value.
func NewTerms(currencyCode string, lineItems []LineItem, acceptanceCriteria string, paymentTermDays int64) (Terms, error) {
	currencyCode = strings.TrimSpace(currencyCode)
	acceptanceCriteria = strings.TrimSpace(acceptanceCriteria)
	if !validCurrencyCode(currencyCode) {
		return Terms{}, fmt.Errorf("%w: %q", ErrInvalidCurrency, currencyCode)
	}
	if len(lineItems) == 0 || acceptanceCriteria == "" || paymentTermDays < 0 {
		return Terms{}, ErrInvalidTerms
	}
	copiedItems := append([]LineItem(nil), lineItems...)
	for _, item := range copiedItems {
		if !item.valid(currencyCode) {
			return Terms{}, ErrInvalidTerms
		}
	}
	return Terms{
		currencyCode:       currencyCode,
		lineItems:          copiedItems,
		acceptanceCriteria: acceptanceCriteria,
		paymentTermDays:    paymentTermDays,
	}, nil
}

// CurrencyCode returns the terms' explicit currency code.
func (t Terms) CurrencyCode() string {
	return t.currencyCode
}

// LineItems returns a defensive copy of the line items.
func (t Terms) LineItems() []LineItem {
	return append([]LineItem(nil), t.lineItems...)
}

// AcceptanceCriteria returns the terms' acceptance criteria.
func (t Terms) AcceptanceCriteria() string {
	return t.acceptanceCriteria
}

// PaymentTermDays returns the non-negative payment term in days.
func (t Terms) PaymentTermDays() int64 {
	return t.paymentTermDays
}

func (t Terms) valid() bool {
	if !validCurrencyCode(t.currencyCode) || len(t.lineItems) == 0 ||
		strings.TrimSpace(t.acceptanceCriteria) == "" || t.paymentTermDays < 0 {
		return false
	}
	for _, item := range t.lineItems {
		if !item.valid(t.currencyCode) {
			return false
		}
	}
	return true
}

func (t Terms) clone() Terms {
	t.lineItems = append([]LineItem(nil), t.lineItems...)
	return t
}
