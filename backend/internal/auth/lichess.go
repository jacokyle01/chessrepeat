package auth

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"time"
)

// LichessUIDPrefix namespaces Lichess accounts in users.token_id, so a
// Lichess id can never collide with a Firebase uid.
const LichessUIDPrefix = "lichess:"

// LichessBaseURL is where tokens are checked. A var so tests (or a
// self-hosted lila) can point it elsewhere.
var LichessBaseURL = "https://lichess.org"

var lichessClient = &http.Client{Timeout: 10 * time.Second}

// LichessAccount is the part of GET /api/account we use.
type LichessAccount struct {
	ID       string `json:"id"`
	Username string `json:"username"`
}

// VerifyLichessToken asks Lichess who owns accessToken. A token Lichess
// accepts is proof the bearer controls that account: Lichess only issues
// it after the user approves our client in their browser.
func VerifyLichessToken(ctx context.Context, accessToken string) (*LichessAccount, error) {
	req, err := http.NewRequestWithContext(ctx, "GET", LichessBaseURL+"/api/account", nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Authorization", "Bearer "+accessToken)
	req.Header.Set("Accept", "application/json")

	res, err := lichessClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("lichess /api/account: status %d", res.StatusCode)
	}

	var acct LichessAccount
	if err := json.NewDecoder(res.Body).Decode(&acct); err != nil {
		return nil, err
	}
	if acct.ID == "" {
		return nil, errors.New("lichess /api/account: no id")
	}
	return &acct, nil
}
