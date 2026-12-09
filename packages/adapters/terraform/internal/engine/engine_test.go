package engine

import (
	"encoding/json"
	"os"
	"sync"
	"testing"
)

type conformanceCase struct {
	Request  string `json:"request"`
	Response string `json:"response"`
}

// The corpus pairs each request with the response Node.js produced for it from the
// unbundled TypeScript packages (see scripts/build-engine.mjs).
func loadCorpus(t *testing.T) []conformanceCase {
	t.Helper()

	data, err := os.ReadFile("dist/conformance.json")
	if err != nil {
		t.Fatalf("reading the conformance corpus (run `npm run build` first): %v", err)
	}
	var corpus []conformanceCase
	if err := json.Unmarshal(data, &corpus); err != nil {
		t.Fatalf("parsing the conformance corpus: %v", err)
	}
	if len(corpus) < 500 {
		t.Fatalf("the conformance corpus has only %d requests", len(corpus))
	}
	return corpus
}

func TestEvaluateMatchesNodeForTheWholeCorpus(t *testing.T) {
	engine, err := New()
	if err != nil {
		t.Fatal(err)
	}

	for _, testCase := range loadCorpus(t) {
		response, err := engine.Evaluate(testCase.Request)
		if err != nil {
			t.Fatalf("request %s: %v", testCase.Request, err)
		}
		if response != testCase.Response {
			t.Fatalf("request %s\n got: %s\nwant: %s", testCase.Request, response, testCase.Response)
		}
	}
}

func TestEvaluateIsSafeForConcurrentUse(t *testing.T) {
	engine, err := New()
	if err != nil {
		t.Fatal(err)
	}
	corpus := loadCorpus(t)[:64]

	var group sync.WaitGroup
	for worker := 0; worker < 8; worker++ {
		group.Add(1)
		go func() {
			defer group.Done()
			for _, testCase := range corpus {
				response, err := engine.Evaluate(testCase.Request)
				if err != nil || response != testCase.Response {
					t.Errorf("request %s: got %s, %v", testCase.Request, response, err)
					return
				}
			}
		}()
	}
	group.Wait()
}

func TestEvaluateReportsMalformedJSONAsAnError(t *testing.T) {
	engine, err := New()
	if err != nil {
		t.Fatal(err)
	}
	if _, err := engine.Evaluate("{"); err == nil {
		t.Fatal("expected an error for malformed JSON")
	}
}
