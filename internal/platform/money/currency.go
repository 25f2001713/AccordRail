package money

import (
	"errors"
	"fmt"
)

var ErrInvalidCurrency = errors.New("invalid or unsupported currency")

// Currency contains an ISO 4217 code and its supported minor-unit exponent.
// Its zero value is invalid; use ParseCurrency to create a Currency.
type Currency struct {
	code     string
	exponent uint8
}

// Supported minor-unit exponents are 0 (JPY, KRW, VND), 2 (AED, AUD, BRL,
// CAD, CHF, CNY, EUR, GBP, HKD, INR, MXN, NZD, SAR, SGD, USD, ZAR), and 3
// (BHD, JOD, KWD, OMR, TND). Add codes only with a verified ISO 4217 exponent.
var currencyExponents = map[string]uint8{
	"AED": 2,
	"AUD": 2,
	"BRL": 2,
	"BHD": 3,
	"CAD": 2,
	"CHF": 2,
	"CNY": 2,
	"EUR": 2,
	"GBP": 2,
	"HKD": 2,
	"INR": 2,
	"JOD": 3,
	"JPY": 0,
	"KRW": 0,
	"KWD": 3,
	"MXN": 2,
	"NZD": 2,
	"OMR": 3,
	"SAR": 2,
	"SGD": 2,
	"TND": 3,
	"USD": 2,
	"VND": 0,
	"ZAR": 2,
}

// ParseCurrency validates a supported uppercase ISO 4217 code. This package
// intentionally rejects codes outside its explicit exponent table.
func ParseCurrency(code string) (Currency, error) {
	exponent, ok := currencyExponents[code]
	if !ok {
		return Currency{}, fmt.Errorf("%w: %q", ErrInvalidCurrency, code)
	}
	return Currency{code: code, exponent: exponent}, nil
}

// Code returns the ISO 4217 code, or an empty string for an invalid Currency.
func (c Currency) Code() string {
	return c.code
}

// Exponent returns the number of decimal places in the currency's minor unit.
// It returns an error for the zero-value Currency.
func (c Currency) Exponent() (int, error) {
	if !c.IsValid() {
		return 0, ErrInvalidCurrency
	}
	return int(c.exponent), nil
}

func (c Currency) IsValid() bool {
	exponent, ok := currencyExponents[c.code]
	return ok && c.exponent == exponent
}
