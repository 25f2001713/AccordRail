package reconciliation

import (
	"bytes"
	"encoding/json"
	"errors"
	"go/parser"
	"go/token"
	"math"
	"math/big"
	"math/rand"
	"os"
	"reflect"
	"strconv"
	"strings"
	"testing"
	"time"
)

var evaluatedAt = time.Date(2027, 1, 2, 3, 4, 5, 0, time.UTC)

func usd(minor int64) Money { return Money{MinorUnits: minor, Currency: "USD"} }

// exactMatch is 10,000 components at USD 2.50, all delivered, accepted and
// invoiced, with 10% tax.
func exactMatch() ReconciliationInput {
	return ReconciliationInput{
		TransactionID: "txn-1", AgreementVersionID: "agreement-1-v2", InvoiceID: "inv-1",
		RuleSetVersion: RuleSetV1, EvaluatedAt: evaluatedAt, Unit: "components",
		ContractedQuantity: 10_000, ContractUnitPrice: usd(250),
		DeliveredQuantity: 10_000, AcceptedQuantity: 10_000,
		InvoicedQuantity: 10_000, InvoicedUnitPrice: usd(250),
		InvoicedSubtotal: usd(2_500_000), InvoicedTax: usd(250_000), InvoicedTotal: usd(2_750_000),
	}
}

func invoice(in *ReconciliationInput, quantity, price int64) {
	in.InvoicedQuantity = quantity
	in.InvoicedUnitPrice = usd(price)
	in.InvoicedSubtotal = usd(quantity * price)
	in.InvoicedTax = usd(0)
	in.InvoicedTotal = usd(quantity * price)
}

type finding struct {
	category                     Category
	expected, actual, difference string
}

func TestReconcile(t *testing.T) {
	tests := []struct {
		name   string
		change func(*ReconciliationInput)
		status Status
		want   []finding
	}{
		{"exact match", func(*ReconciliationInput) {}, StatusMatched, nil},
		{"product brief partial delivery", func(in *ReconciliationInput) {
			in.DeliveredQuantity, in.AcceptedQuantity = 9_800, 9_750
		}, StatusDiscrepancyDetected, []finding{
			{CategoryDeliveryShortfall, "10000", "9800", "-200"},
			{CategoryAcceptanceShortfall, "9800", "9750", "-50"},
			{CategoryInvoiceQuantityExceedsAccepted, "9750", "10000", "250"},
			{CategoryInvoiceAmountMismatch, "2437500", "2500000", "62500"},
		}},
		{"invoice follows the accepted quantity", func(in *ReconciliationInput) {
			in.DeliveredQuantity, in.AcceptedQuantity = 9_800, 9_750
			invoice(in, 9_750, 250)
		}, StatusPartiallyReconciled, []finding{
			{CategoryDeliveryShortfall, "10000", "9800", "-200"},
			{CategoryAcceptanceShortfall, "9800", "9750", "-50"},
		}},
		{"zero delivery, nothing invoiced", func(in *ReconciliationInput) {
			in.DeliveredQuantity, in.AcceptedQuantity = 0, 0
			invoice(in, 0, 250)
		}, StatusPartiallyReconciled, []finding{
			{CategoryDeliveryShortfall, "10000", "0", "-10000"},
		}},
		{"over-delivery", func(in *ReconciliationInput) {
			in.DeliveredQuantity = 10_005
		}, StatusDiscrepancyDetected, []finding{
			{CategoryDeliveryExcess, "10000", "10005", "5"},
			{CategoryAcceptanceShortfall, "10005", "10000", "-5"},
		}},
		{"accepted more than delivered", func(in *ReconciliationInput) {
			in.DeliveredQuantity = 9_999
		}, StatusDiscrepancyDetected, []finding{
			{CategoryDeliveryShortfall, "10000", "9999", "-1"},
			{CategoryAcceptanceExceedsDelivered, "9999", "10000", "1"},
		}},
		{"under-billed quantity", func(in *ReconciliationInput) {
			invoice(in, 9_999, 250)
		}, StatusDiscrepancyDetected, []finding{
			{CategoryInvoiceQuantityBelowAccepted, "10000", "9999", "-1"},
			{CategoryInvoiceAmountMismatch, "2500000", "2499750", "-250"},
		}},
		{"unit price mismatch", func(in *ReconciliationInput) {
			invoice(in, 10_000, 260)
		}, StatusDiscrepancyDetected, []finding{
			{CategoryUnitPriceMismatch, "250", "260", "10"},
			{CategoryInvoiceAmountMismatch, "2500000", "2600000", "100000"},
		}},
		{"subtotal arithmetic mismatch", func(in *ReconciliationInput) {
			in.InvoicedSubtotal, in.InvoicedTotal = usd(2_500_001), usd(2_750_001)
		}, StatusDiscrepancyDetected, []finding{
			{CategoryInvoiceSubtotalMismatch, "2500000", "2500001", "1"},
			{CategoryInvoiceAmountMismatch, "2500000", "2500001", "1"},
		}},
		{"tax and total mismatch", func(in *ReconciliationInput) {
			in.InvoicedTotal = usd(2_750_100)
		}, StatusDiscrepancyDetected, []finding{
			{CategoryInvoiceTotalMismatch, "2750000", "2750100", "100"},
		}},
		{"currency mismatch compares no amounts across currencies", func(in *ReconciliationInput) {
			for _, amount := range []*Money{&in.InvoicedUnitPrice, &in.InvoicedSubtotal, &in.InvoicedTax, &in.InvoicedTotal} {
				amount.Currency = "EUR"
			}
			in.InvoicedUnitPrice.MinorUnits = 999
			in.InvoicedSubtotal.MinorUnits, in.InvoicedTotal.MinorUnits = 9_990_000, 10_240_000
		}, StatusDiscrepancyDetected, []finding{
			{CategoryCurrencyMismatch, "USD", "EUR", ""},
		}},
		{"largest amount that fits", func(in *ReconciliationInput) {
			in.ContractedQuantity, in.DeliveredQuantity, in.AcceptedQuantity = 1, 1, 1
			in.ContractUnitPrice = usd(math.MaxInt64)
			invoice(in, 1, math.MaxInt64)
		}, StatusMatched, nil},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			in := exactMatch()
			test.change(&in)
			run, err := Reconcile(in)
			if err != nil {
				t.Fatalf("Reconcile: %v", err)
			}
			var got []finding
			for _, d := range run.Discrepancies {
				got = append(got, finding{d.Category, d.Expected, d.Actual, d.Difference})
				if d.Explanation == "" || d.UnitOrCurrency == "" {
					t.Errorf("%s lacks an explanation or a unit", d.Category)
				}
			}
			if !reflect.DeepEqual(got, test.want) {
				t.Errorf("discrepancies\n got: %v\nwant: %v", got, test.want)
			}
			if run.Status != test.status {
				t.Errorf("status = %q, want %q", run.Status, test.status)
			}
			if !reflect.DeepEqual(run.Input, in) {
				t.Errorf("input snapshot differs: %+v", run.Input)
			}
		})
	}
}

func TestReconcileRejects(t *testing.T) {
	tests := []struct {
		name   string
		change func(*ReconciliationInput)
		want   error
	}{
		{"unknown rule set", func(in *ReconciliationInput) { in.RuleSetVersion = "v2" }, ErrUnknownRuleSet},
		{"missing transaction", func(in *ReconciliationInput) { in.TransactionID = " " }, ErrInvalidInput},
		{"missing agreement version", func(in *ReconciliationInput) { in.AgreementVersionID = "" }, ErrInvalidInput},
		{"missing unit", func(in *ReconciliationInput) { in.Unit = "" }, ErrInvalidInput},
		{"missing timestamp", func(in *ReconciliationInput) { in.EvaluatedAt = time.Time{} }, ErrInvalidInput},
		{"local timestamp", func(in *ReconciliationInput) {
			in.EvaluatedAt = evaluatedAt.In(time.FixedZone("IST", 19_800))
		}, ErrInvalidInput},
		{"negative quantity", func(in *ReconciliationInput) { in.AcceptedQuantity = -1 }, ErrNegativeValue},
		{"negative amount", func(in *ReconciliationInput) { in.InvoicedTax = usd(-1) }, ErrNegativeValue},
		{"bad currency code", func(in *ReconciliationInput) { in.ContractUnitPrice.Currency = "usd" }, ErrInvalidInput},
		{"mixed invoice currencies", func(in *ReconciliationInput) { in.InvoicedTax.Currency = "EUR" }, ErrCurrencyMismatch},
		{"invoice product overflows", func(in *ReconciliationInput) {
			in.InvoicedQuantity, in.InvoicedUnitPrice = math.MaxInt64, usd(2)
		}, ErrOverflow},
		{"agreed value overflows", func(in *ReconciliationInput) {
			in.AcceptedQuantity, in.ContractUnitPrice = 2, usd(math.MaxInt64)
		}, ErrOverflow},
		{"subtotal plus tax overflows", func(in *ReconciliationInput) {
			in.InvoicedSubtotal, in.InvoicedTax = usd(math.MaxInt64), usd(1)
		}, ErrOverflow},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			in := exactMatch()
			test.change(&in)
			run, err := Reconcile(in)
			if !errors.Is(err, test.want) {
				t.Fatalf("error = %v, want %v", err, test.want)
			}
			if run.Status != "" || run.Discrepancies != nil {
				t.Errorf("a rejected input returned a run: %+v", run)
			}
		})
	}
}

func TestReconcileIsDeterministic(t *testing.T) {
	in := exactMatch()
	in.DeliveredQuantity, in.AcceptedQuantity = 9_800, 9_750
	in.InvoicedTotal = usd(1)

	encode := func(input ReconciliationInput) []byte {
		run, err := Reconcile(input)
		if err != nil {
			t.Fatalf("Reconcile: %v", err)
		}
		data, err := json.Marshal(run)
		if err != nil {
			t.Fatalf("Marshal: %v", err)
		}
		return data
	}

	first := encode(in)
	for range 100 {
		if next := encode(in); !bytes.Equal(first, next) {
			t.Fatalf("runs differ:\n%s\n%s", first, next)
		}
	}
	// The same instant in a differently named zero-offset zone encodes the same.
	in.EvaluatedAt = evaluatedAt.In(time.FixedZone("GMT", 0))
	if next := encode(in); !bytes.Equal(first, next) {
		t.Fatalf("zone name changed the run:\n%s\n%s", first, next)
	}
}

// TestInvariants checks random inputs against exact big-integer arithmetic.
func TestInvariants(t *testing.T) {
	random := rand.New(rand.NewSource(1))
	values := []int64{0, 1, 2, 3, 100, 3_037_000_499, 3_037_000_500, math.MaxInt64 / 2, math.MaxInt64 - 1, math.MaxInt64}
	pick := func() int64 { return values[random.Intn(len(values))] }
	product := func(a, b int64) *big.Int { return new(big.Int).Mul(big.NewInt(a), big.NewInt(b)) }

	for range 20_000 {
		in := exactMatch()
		in.ContractedQuantity, in.DeliveredQuantity, in.AcceptedQuantity, in.InvoicedQuantity = pick(), pick(), pick(), pick()
		in.ContractUnitPrice, in.InvoicedUnitPrice = usd(pick()), usd(pick())
		in.InvoicedSubtotal, in.InvoicedTax, in.InvoicedTotal = usd(pick()), usd(pick()), usd(pick())

		sum := new(big.Int).Add(big.NewInt(in.InvoicedSubtotal.MinorUnits), big.NewInt(in.InvoicedTax.MinorUnits))
		tooLarge := !product(in.InvoicedQuantity, in.InvoicedUnitPrice.MinorUnits).IsInt64() ||
			!product(in.AcceptedQuantity, in.ContractUnitPrice.MinorUnits).IsInt64() || !sum.IsInt64()

		run, err := Reconcile(in)
		if tooLarge {
			if !errors.Is(err, ErrOverflow) {
				t.Fatalf("want overflow for %+v, got %v", in, err)
			}
			continue
		}
		if err != nil {
			t.Fatalf("Reconcile(%+v): %v", in, err)
		}
		if (run.Status == StatusMatched) != (len(run.Discrepancies) == 0) {
			t.Fatalf("status %q with %d discrepancies", run.Status, len(run.Discrepancies))
		}
		for _, d := range run.Discrepancies {
			expected, _ := strconv.ParseInt(d.Expected, 10, 64)
			actual, _ := strconv.ParseInt(d.Actual, 10, 64)
			want := new(big.Int).Sub(big.NewInt(actual), big.NewInt(expected)).String()
			if d.Difference != want || expected == actual {
				t.Fatalf("bad difference: %+v", d)
			}
		}
	}
}

func TestPackageStaysPure(t *testing.T) {
	entries, err := os.ReadDir(".")
	if err != nil {
		t.Fatal(err)
	}
	for _, entry := range entries {
		name := entry.Name()
		if !strings.HasSuffix(name, ".go") || strings.HasSuffix(name, "_test.go") {
			continue
		}
		file, err := parser.ParseFile(token.NewFileSet(), name, nil, parser.ImportsOnly)
		if err != nil {
			t.Fatal(err)
		}
		for _, spec := range file.Imports {
			path, _ := strconv.Unquote(spec.Path.Value)
			if strings.HasPrefix(path, "net") || strings.HasPrefix(path, "database") || strings.Contains(path, "pgx") {
				t.Errorf("%s imports %s", name, path)
			}
		}
		source, err := os.ReadFile(name)
		if err != nil {
			t.Fatal(err)
		}
		for _, banned := range []string{"float32", "float64", "time.Now("} {
			// The package comment and docs may name these; code may not.
			for line := range strings.Lines(string(source)) {
				if code, _, _ := strings.Cut(line, "//"); strings.Contains(code, banned) {
					t.Errorf("%s uses %s", name, banned)
				}
			}
		}
	}
}
