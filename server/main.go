package main

import (
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"sort"
	"sync"
)

// Score represents a single scoreboard entry
type Score struct {
	Name  string `json:"name"`
	Rank  int    `json:"rank"`
	Score int    `json:"score"`
	Time  string `json:"time"`
}

// scoreSubmission is what the client POSTs (no rank field needed)
type scoreSubmission struct {
	Name  string `json:"name"`
	Score int    `json:"score"`
	Time  string `json:"time"`
}

const scoresFile = "scores.json"

var (
	mu     sync.Mutex
	scores []Score
)

func main() {
	// Load existing scores from file
	loadScores()

	mux := http.NewServeMux()
	mux.HandleFunc("/scores", handleScores)

	fmt.Println("Scoreboard API server running on http://localhost:8080")
	log.Fatal(http.ListenAndServe(":8080", mux))
}

// handleScores routes GET, POST, and OPTIONS to the correct handler
func handleScores(w http.ResponseWriter, r *http.Request) {
	// CORS headers for every response
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type")

	switch r.Method {
	case http.MethodOptions:
		// Preflight — just return 200 with CORS headers
		w.WriteHeader(http.StatusOK)
	case http.MethodGet:
		handleGetScores(w, r)
	case http.MethodPost:
		handlePostScore(w, r)
	default:
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
	}
}

// handleGetScores returns all scores sorted by score descending
func handleGetScores(w http.ResponseWriter, r *http.Request) {
	mu.Lock()
	defer mu.Unlock()

	sortAndRank()

	w.Header().Set("Content-Type", "application/json")
	if err := json.NewEncoder(w).Encode(scores); err != nil {
		http.Error(w, "Failed to encode scores", http.StatusInternalServerError)
	}
}

// handlePostScore adds a new score entry
func handlePostScore(w http.ResponseWriter, r *http.Request) {
	body, err := io.ReadAll(r.Body)
	if err != nil {
		http.Error(w, "Failed to read request body", http.StatusBadRequest)
		return
	}
	defer r.Body.Close()

	var submission scoreSubmission
	if err := json.Unmarshal(body, &submission); err != nil {
		http.Error(w, "Invalid JSON", http.StatusBadRequest)
		return
	}

	// Validate required fields
	if submission.Name == "" || submission.Score == 0 || submission.Time == "" {
		http.Error(w, "Missing required fields: name, score, time", http.StatusBadRequest)
		return
	}

	mu.Lock()
	defer mu.Unlock()

	// Append the new score
	scores = append(scores, Score{
		Name:  submission.Name,
		Score: submission.Score,
		Time:  submission.Time,
	})

	// Sort and recalculate ranks
	sortAndRank()

	// Persist to file
	if err := saveScores(); err != nil {
		http.Error(w, "Failed to save score", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(scores)
}

// sortAndRank sorts scores descending and assigns rank 1, 2, 3, ...
func sortAndRank() {
	sort.Slice(scores, func(i, j int) bool {
		return scores[i].Score > scores[j].Score
	})
	for i := range scores {
		scores[i].Rank = i + 1
	}
}

// loadScores reads scores.json into memory
func loadScores() {
	mu.Lock()
	defer mu.Unlock()

	data, err := os.ReadFile(scoresFile)
	if err != nil {
		// File doesn't exist yet — start empty
		scores = []Score{}
		return
	}

	if err := json.Unmarshal(data, &scores); err != nil {
		log.Printf("Warning: could not parse %s, starting empty: %v", scoresFile, err)
		scores = []Score{}
		return
	}

	sortAndRank()
}

// saveScores writes the current scores slice to scores.json
func saveScores() error {
	data, err := json.MarshalIndent(scores, "", "  ")
	if err != nil {
		return err
	}
	return os.WriteFile(scoresFile, data, 0644)
}
