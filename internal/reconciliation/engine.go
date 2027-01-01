package reconciliation

import (
	"fmt"
	"math"
	"strconv"
	"strings"
)

// ruleSetV1 is the released behaviour of RuleSetV1. Do not change its results:
// a change to the rules is a new RuleSet.
type ruleSetV1 struct{}

func (ruleSetV1) Version() string { return RuleSetV1 }

// Reconcile applies the v1 rules.
//
// Input that cannot be evaluated returns an error and no run. A contract and an
// invoice in different currencies is a finding, not an error: the run records a
// currency_mismatch and skips the rules that would compare amounts across the
// two currencies. An invoice whose own amounts use different currencies is
// rejected with ErrCurrencyMismatch.
func (ruleSetV1) Reconcile(in ReconciliationInput) (ReconciliationRun, error) {
	if err := validate(in); err != nil {
		return ReconciliationRun{}, err
	}
	// Drop any monotonic reading and zone name so equal instants encode equally.
	in.EvaluatedAt = in.EvaluatedAt.UTC().Round(0)

	sameCurrency := in.ContractUnitPrice.Currency == in.InvoicedSubtotal.Currency

	// Both products are computed before any finding so that an input is either
	// evaluated in full or rejected.
	invoicedLines, err := multiply(in.InvoicedQuantity, in.InvoicedUnitPrice.MinorUnits)
	if err != nil {
		return ReconciliationRun{}, fmt.Errorf("invoiced quantity times unit price: %w", err)
	}
	invoicedSum, err := add(in.InvoicedSubtotal.MinorUnits, in.InvoicedTax.MinorUnits)
	if err != nil {
		return ReconciliationRun{}, fmt.Errorf("invoiced subtotal plus tax: %w", err)
	}
	var acceptedValue int64
	if sameCurrency {
		acceptedValue, err = multiply(in.AcceptedQuantity, in.ContractUnitPrice.MinorUnits)
		if err != nil {
			return ReconciliationRun{}, fmt.Errorf("accepted quantity times contract price: %w", err)
		}
	}

	found := []Discrepancy{}
	compare := func(category Category, expected, actual int64, unit, explanation string) {
		found = append(found, Discrepancy{
			Category:       category,
			Expected:       strconv.FormatInt(expected, 10),
			Actual:         strconv.FormatInt(actual, 10),
			Difference:     strconv.FormatInt(actual-expected, 10), // both are non-negative
			UnitOrCurrency: unit,
			Explanation:    explanation,
		})
	}

	currency := in.InvoicedSubtotal.Currency
	if !sameCurrency {
		found = append(found, Discrepancy{
			Category:       CategoryCurrencyMismatch,
			Expected:       in.ContractUnitPrice.Currency,
			Actual:         currency,
			UnitOrCurrency: "currency",
			Explanation: fmt.Sprintf("The agreement is priced in %s but the invoice is in %s; prices and amounts were not compared.",
				in.ContractUnitPrice.Currency, currency),
		})
	}

	switch contracted, delivered := in.ContractedQuantity, in.DeliveredQuantity; {
	case delivered < contracted:
		compare(CategoryDeliveryShortfall, contracted, delivered, in.Unit,
			fmt.Sprintf("Delivered %d of %d contracted %s; %d are outstanding.", delivered, contracted, in.Unit, contracted-delivered))
	case delivered > contracted:
		compare(CategoryDeliveryExcess, contracted, delivered, in.Unit,
			fmt.Sprintf("Delivered %d %s, %d more than the %d contracted.", delivered, in.Unit, delivered-contracted, contracted))
	}

	switch delivered, accepted := in.DeliveredQuantity, in.AcceptedQuantity; {
	case accepted < delivered:
		compare(CategoryAcceptanceShortfall, delivered, accepted, in.Unit,
			fmt.Sprintf("Accepted %d of %d delivered %s; %d were not accepted.", accepted, delivered, in.Unit, delivered-accepted))
	case accepted > delivered:
		compare(CategoryAcceptanceExceedsDelivered, delivered, accepted, in.Unit,
			fmt.Sprintf("Accepted %d %s although only %d were delivered; check the records.", accepted, in.Unit, delivered))
	}

	switch accepted, invoiced := in.AcceptedQuantity, in.InvoicedQuantity; {
	case invoiced > accepted:
		compare(CategoryInvoiceQuantityExceedsAccepted, accepted, invoiced, in.Unit,
			fmt.Sprintf("Invoiced %d %s but only %d were accepted.", invoiced, in.Unit, accepted))
	case invoiced < accepted:
		compare(CategoryInvoiceQuantityBelowAccepted, accepted, invoiced, in.Unit,
			fmt.Sprintf("Invoiced %d %s although %d were accepted.", invoiced, in.Unit, accepted))
	}

	if sameCurrency && in.InvoicedUnitPrice.MinorUnits != in.ContractUnitPrice.MinorUnits {
		compare(CategoryUnitPriceMismatch, in.ContractUnitPrice.MinorUnits, in.InvoicedUnitPrice.MinorUnits, currency,
			fmt.Sprintf("The invoiced unit price is %d %s minor units; the agreement says %d.",
				in.InvoicedUnitPrice.MinorUnits, currency, in.ContractUnitPrice.MinorUnits))
	}

	if in.InvoicedSubtotal.MinorUnits != invoicedLines {
		compare(CategoryInvoiceSubtotalMismatch, invoicedLines, in.InvoicedSubtotal.MinorUnits, currency,
			fmt.Sprintf("The invoice subtotal is %d %s minor units, but its quantity times its unit price is %d.",
				in.InvoicedSubtotal.MinorUnits, currency, invoicedLines))
	}

	if sameCurrency && in.InvoicedSubtotal.MinorUnits != acceptedValue {
		compare(CategoryInvoiceAmountMismatch, acceptedValue, in.InvoicedSubtotal.MinorUnits, currency,
			fmt.Sprintf("The accepted quantity at the agreed price is %d %s minor units; the invoice subtotal is %d.",
				acceptedValue, currency, in.InvoicedSubtotal.MinorUnits))
	}

	if in.InvoicedTotal.MinorUnits != invoicedSum {
		compare(CategoryInvoiceTotalMismatch, invoicedSum, in.InvoicedTotal.MinorUnits, currency,
			fmt.Sprintf("The invoice total is %d %s minor units, but its subtotal plus tax is %d.",
				in.InvoicedTotal.MinorUnits, currency, invoicedSum))
	}

	return ReconciliationRun{Input: in, Status: statusFor(found), Discrepancies: found}, nil
}

// statusFor treats only fulfilment shortfalls as partial. Anything else, including
// a category added later, counts as a discrepancy.
func statusFor(found []Discrepancy) Status {
	if len(found) == 0 {
		return StatusMatched
	}
	for _, d := range found {
		if d.Category != CategoryDeliveryShortfall && d.Category != CategoryAcceptanceShortfall {
			return StatusDiscrepancyDetected
		}
	}
	return StatusPartiallyReconciled
}

func validate(in ReconciliationInput) error {
	for _, field := range []struct{ name, value string }{
		{"transaction ID", in.TransactionID},
		{"agreement version ID", in.AgreementVersionID},
		{"unit", in.Unit},
	} {
		if strings.TrimSpace(field.value) == "" {
			return fmt.Errorf("%w: %s is required", ErrInvalidInput, field.name)
		}
	}
	if in.EvaluatedAt.IsZero() {
		return fmt.Errorf("%w: evaluation timestamp is required", ErrInvalidInput)
	}
	if _, offset := in.EvaluatedAt.Zone(); offset != 0 {
		return fmt.Errorf("%w: evaluation timestamp must be UTC", ErrInvalidInput)
	}

	for _, field := range []struct {
		name  string
		value int64
	}{
		{"contracted quantity", in.ContractedQuantity},
		{"delivered quantity", in.DeliveredQuantity},
		{"accepted quantity", in.AcceptedQuantity},
		{"invoiced quantity", in.InvoicedQuantity},
	} {
		if field.value < 0 {
			return fmt.Errorf("%w: %s", ErrNegativeValue, field.name)
		}
	}

	for _, field := range []struct {
		name   string
		amount Money
	}{
		{"contract unit price", in.ContractUnitPrice},
		{"invoiced unit price", in.InvoicedUnitPrice},
		{"invoiced subtotal", in.InvoicedSubtotal},
		{"invoiced tax", in.InvoicedTax},
		{"invoiced total", in.InvoicedTotal},
	} {
		if field.amount.MinorUnits < 0 {
			return fmt.Errorf("%w: %s", ErrNegativeValue, field.name)
		}
		if !isCurrencyCode(field.amount.Currency) {
			return fmt.Errorf("%w: %s needs a three-letter upper-case currency code", ErrInvalidInput, field.name)
		}
	}

	invoiceCurrency := in.InvoicedSubtotal.Currency
	for _, amount := range []Money{in.InvoicedUnitPrice, in.InvoicedTax, in.InvoicedTotal} {
		if amount.Currency != invoiceCurrency {
			return fmt.Errorf("%w: %s and %s", ErrCurrencyMismatch, invoiceCurrency, amount.Currency)
		}
	}
	return nil
}

func isCurrencyCode(code string) bool {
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

// multiply and add expect non-negative operands, which validate guarantees.
func multiply(a, b int64) (int64, error) {
	if a != 0 && b > math.MaxInt64/a {
		return 0, ErrOverflow
	}
	return a * b, nil
}

func add(a, b int64) (int64, error) {
	if b > math.MaxInt64-a {
		return 0, ErrOverflow
	}
	return a + b, nil
}
