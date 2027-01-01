package money

import (
	"encoding/json"
	"errors"
	"math"
	"testing"
)

func TestParseCurrency(t *testing.T) {
	tests := []struct {
		code     string
		exponent int
		wantErr  bool
	}{
		{code: "USD", exponent: 2},
		{code: "JPY", exponent: 0},
		{code: "KWD", exponent: 3},
		{code: "usd", wantErr: true},
		{code: "ZZZ", wantErr: true},
		{code: "US", wantErr: true},
	}

	for _, tc := range tests {
		t.Run(tc.code, func(t *testing.T) {
			currency, err := ParseCurrency(tc.code)
			if tc.wantErr {
				if !errors.Is(err, ErrInvalidCurrency) {
					t.Fatalf("ParseCurrency(%q) error = %v, want ErrInvalidCurrency", tc.code, err)
				}
				return
			}
			if err != nil {
				t.Fatalf("ParseCurrency(%q) error = %v", tc.code, err)
			}
			exponent, err := currency.Exponent()
			if err != nil || exponent != tc.exponent {
				t.Fatalf("Exponent() = %d, %v; want %d, nil", exponent, err, tc.exponent)
			}
		})
	}
}

func TestParseDecimal(t *testing.T) {
	usd := mustCurrency(t, "USD")
	jpy := mustCurrency(t, "JPY")
	tests := []struct {
		name     string
		raw      string
		currency Currency
		want     string
		wantErr  error
	}{
		{name: "integer decimal", raw: "10", currency: usd, want: "10.00"},
		{name: "one fractional digit", raw: "10.5", currency: usd, want: "10.50"},
		{name: "negative", raw: "-0.25", currency: usd, want: "-0.25"},
		{name: "negative zero", raw: "-0.00", currency: usd, want: "0.00"},
		{name: "zero decimal currency", raw: "123", currency: jpy, want: "123"},
		{name: "euro precision", raw: "0.01", currency: mustCurrency(t, "EUR"), want: "0.01"},
		{name: "rupee precision", raw: "1234.56", currency: mustCurrency(t, "INR"), want: "1234.56"},
		{name: "three decimal precision", raw: "1.234", currency: mustCurrency(t, "KWD"), want: "1.234"},
		{name: "minimum int64", raw: "-92233720368547758.08", currency: usd, want: "-92233720368547758.08"},
		{name: "maximum int64", raw: "92233720368547758.07", currency: usd, want: "92233720368547758.07"},
		{name: "excess precision", raw: "10.999", currency: usd, wantErr: ErrInvalidDecimal},
		{name: "decimal for zero exponent", raw: "10.0", currency: jpy, wantErr: ErrInvalidDecimal},
		{name: "leading decimal point", raw: ".5", currency: usd, wantErr: ErrInvalidDecimal},
		{name: "trailing decimal point", raw: "1.", currency: usd, wantErr: ErrInvalidDecimal},
		{name: "leading plus", raw: "+1", currency: usd, wantErr: ErrInvalidDecimal},
		{name: "multiple signs", raw: "--1", currency: usd, wantErr: ErrInvalidDecimal},
		{name: "whitespace", raw: " 1", currency: usd, wantErr: ErrInvalidDecimal},
		{name: "scientific notation", raw: "1e5", currency: usd, wantErr: ErrInvalidDecimal},
		{name: "nan", raw: "NaN", currency: usd, wantErr: ErrInvalidDecimal},
		{name: "infinity", raw: "Inf", currency: usd, wantErr: ErrInvalidDecimal},
		{name: "invalid character", raw: "1a", currency: usd, wantErr: ErrInvalidDecimal},
		{name: "positive overflow", raw: "92233720368547758.08", currency: usd, wantErr: ErrOverflow},
		{name: "negative overflow", raw: "-92233720368547758.09", currency: usd, wantErr: ErrOverflow},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			money, err := ParseDecimal(tc.raw, tc.currency)
			if tc.wantErr != nil {
				if !errors.Is(err, tc.wantErr) {
					t.Fatalf("ParseDecimal(%q) error = %v, want %v", tc.raw, err, tc.wantErr)
				}
				return
			}
			if err != nil {
				t.Fatalf("ParseDecimal(%q) error = %v", tc.raw, err)
			}
			if got := money.String(); got != tc.want {
				t.Fatalf("ParseDecimal(%q).String() = %q, want %q", tc.raw, got, tc.want)
			}
		})
	}
}

func TestArithmetic(t *testing.T) {
	usd := mustCurrency(t, "USD")
	eur := mustCurrency(t, "EUR")
	one, _ := New(100, usd)
	two, _ := New(200, usd)
	otherCurrency, _ := New(100, eur)

	tests := []struct {
		name    string
		run     func() (Money, error)
		want    int64
		wantErr error
	}{
		{name: "add", run: func() (Money, error) { return one.Add(two) }, want: 300},
		{name: "subtract", run: func() (Money, error) { return one.Sub(two) }, want: -100},
		{name: "multiply positive", run: func() (Money, error) { return two.MulInt64(3) }, want: 600},
		{name: "multiply negative", run: func() (Money, error) { return two.MulInt64(-3) }, want: -600},
		{name: "currency mismatch add", run: func() (Money, error) { return one.Add(otherCurrency) }, wantErr: ErrCurrencyMismatch},
		{name: "currency mismatch subtract", run: func() (Money, error) { return one.Sub(otherCurrency) }, wantErr: ErrCurrencyMismatch},
		{name: "positive add overflow", run: func() (Money, error) { a, _ := New(math.MaxInt64, usd); b, _ := New(1, usd); return a.Add(b) }, wantErr: ErrOverflow},
		{name: "negative add overflow", run: func() (Money, error) { a, _ := New(math.MinInt64, usd); b, _ := New(-1, usd); return a.Add(b) }, wantErr: ErrOverflow},
		{name: "positive subtract overflow", run: func() (Money, error) { a, _ := New(math.MaxInt64, usd); b, _ := New(-1, usd); return a.Sub(b) }, wantErr: ErrOverflow},
		{name: "negative subtract overflow", run: func() (Money, error) { a, _ := New(math.MinInt64, usd); b, _ := New(1, usd); return a.Sub(b) }, wantErr: ErrOverflow},
		{name: "multiply overflow", run: func() (Money, error) { a, _ := New(math.MaxInt64, usd); return a.MulInt64(2) }, wantErr: ErrOverflow},
		{name: "positive times negative overflow", run: func() (Money, error) { a, _ := New(math.MaxInt64, usd); return a.MulInt64(-2) }, wantErr: ErrOverflow},
		{name: "negative times positive overflow", run: func() (Money, error) { a, _ := New(math.MinInt64, usd); return a.MulInt64(2) }, wantErr: ErrOverflow},
		{name: "minimum times negative one", run: func() (Money, error) { a, _ := New(math.MinInt64, usd); return a.MulInt64(-1) }, wantErr: ErrOverflow},
		{name: "negative times negative overflow", run: func() (Money, error) { a, _ := New(math.MinInt64, usd); return a.MulInt64(-2) }, wantErr: ErrOverflow},
		{name: "currency mismatch compare", run: func() (Money, error) { _, err := one.Cmp(otherCurrency); return Money{}, err }, wantErr: ErrCurrencyMismatch},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			got, err := tc.run()
			if tc.wantErr != nil {
				if !errors.Is(err, tc.wantErr) {
					t.Fatalf("operation error = %v, want %v", err, tc.wantErr)
				}
				return
			}
			if err != nil || got.Amount() != tc.want {
				t.Fatalf("operation = %d, %v; want %d, nil", got.Amount(), err, tc.want)
			}
		})
	}
}

func TestNegAbsCmpAndPredicates(t *testing.T) {
	usd := mustCurrency(t, "USD")
	negative, _ := New(-125, usd)
	positive, _ := New(125, usd)
	minimum, _ := New(math.MinInt64, usd)

	negated, err := negative.Neg()
	if err != nil || negated.Amount() != 125 {
		t.Fatalf("Neg() = %d, %v; want 125, nil", negated.Amount(), err)
	}
	absolute, err := negative.Abs()
	if err != nil || absolute.Amount() != 125 {
		t.Fatalf("Abs() = %d, %v; want 125, nil", absolute.Amount(), err)
	}
	if _, err := minimum.Neg(); !errors.Is(err, ErrOverflow) {
		t.Fatalf("MinInt64 Neg() error = %v, want ErrOverflow", err)
	}
	if _, err := minimum.Abs(); !errors.Is(err, ErrOverflow) {
		t.Fatalf("MinInt64 Abs() error = %v, want ErrOverflow", err)
	}
	if !negative.IsNegative() || negative.IsZero() {
		t.Fatal("negative amount predicates returned incorrect values")
	}
	zero, _ := New(0, usd)
	if !zero.IsZero() || zero.IsNegative() {
		t.Fatal("zero amount predicates returned incorrect values")
	}
	if comparison, err := negative.Cmp(positive); err != nil || comparison != -1 {
		t.Fatalf("Cmp() = %d, %v; want -1, nil", comparison, err)
	}
}

func TestJSONRoundTripAndValidation(t *testing.T) {
	usd := mustCurrency(t, "USD")
	original, _ := ParseDecimal("-123456789012345.67", usd)
	encoded, err := json.Marshal(original)
	if err != nil {
		t.Fatalf("Marshal() error = %v", err)
	}
	if got, want := string(encoded), `{"amount":"-123456789012345.67","currency":"USD"}`; got != want {
		t.Fatalf("Marshal() = %s, want %s", got, want)
	}

	var decoded Money
	if err := json.Unmarshal(encoded, &decoded); err != nil {
		t.Fatalf("Unmarshal() error = %v", err)
	}
	if decoded != original {
		t.Fatalf("Unmarshal() = %#v, want %#v", decoded, original)
	}

	for _, raw := range []string{
		`{"amount":1.25,"currency":"USD"}`,
		`{"amount":"1.001","currency":"USD"}`,
		`{"amount":"1.00","currency":"ZZZ"}`,
		`{"amount":"1.00","currency":"USD","extra":true}`,
		`{"amount":"1.00","currency":"USD"} {"amount":"2.00","currency":"USD"}`,
	} {
		var got Money
		if err := json.Unmarshal([]byte(raw), &got); err == nil {
			t.Errorf("Unmarshal(%s) error = nil, want error", raw)
		}
	}
}

func TestStringInt64Boundaries(t *testing.T) {
	usd := mustCurrency(t, "USD")
	for _, tc := range []struct {
		amount int64
		want   string
	}{
		{amount: math.MaxInt64, want: "92233720368547758.07"},
		{amount: math.MinInt64, want: "-92233720368547758.08"},
	} {
		value, _ := New(tc.amount, usd)
		if got := value.String(); got != tc.want {
			t.Errorf("String() for %d = %q, want %q", tc.amount, got, tc.want)
		}
	}
}

func mustCurrency(t *testing.T, code string) Currency {
	t.Helper()
	currency, err := ParseCurrency(code)
	if err != nil {
		t.Fatalf("ParseCurrency(%q) error = %v", code, err)
	}
	return currency
}
