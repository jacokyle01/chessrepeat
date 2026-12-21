package api

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"

	"chessrepeat/internal/auth"
	"chessrepeat/internal/domain"
)

func stubLichess(t *testing.T, acct *auth.LichessAccount, err error) {
	t.Helper()
	prev := verifyLichessToken
	verifyLichessToken = func(ctx context.Context, token string) (*auth.LichessAccount, error) {
		return acct, err
	}
	t.Cleanup(func() { verifyLichessToken = prev })
}

func TestLichessLogin_NeedsUsernameSuggestsHandle(t *testing.T) {
	fs := newFakeStore()
	stubLichess(t, &auth.LichessAccount{ID: "magnus", Username: "Magnus"}, nil)

	rr := httptest.NewRecorder()
	LichessLogin(fs)(rr, newJSONRequest("POST", "/login/lichess", `{"accessToken":"lip_x"}`))

	if rr.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", rr.Code)
	}
	var body map[string]any
	if err := json.Unmarshal(rr.Body.Bytes(), &body); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if body["needsUsername"] != true || body["suggestedUsername"] != "magnus" {
		t.Fatalf("got %v, want needsUsername with suggestedUsername=magnus", body)
	}
	if _, ok := fs.usersByToken["lichess:magnus"]; ok {
		t.Fatal("user should not be persisted before username is chosen")
	}
}

func TestLichessLogin_DropsInvalidSuggestion(t *testing.T) {
	fs := newFakeStore()
	stubLichess(t, &auth.LichessAccount{ID: "a-b", Username: "A-B"}, nil)

	rr := httptest.NewRecorder()
	LichessLogin(fs)(rr, newJSONRequest("POST", "/login/lichess", `{"accessToken":"lip_x"}`))

	var body map[string]any
	_ = json.Unmarshal(rr.Body.Bytes(), &body)
	if _, ok := body["suggestedUsername"]; ok {
		t.Fatalf("hyphenated handle shouldn't be suggested, got %v", body)
	}
}

func TestLichessLogin_CreatesNamespacedUser(t *testing.T) {
	fs := newFakeStore()
	stubLichess(t, &auth.LichessAccount{ID: "magnus", Username: "Magnus"}, nil)

	rr := httptest.NewRecorder()
	LichessLogin(fs)(rr, newJSONRequest("POST", "/login/lichess", `{"accessToken":"lip_x","username":"carlsen"}`))

	if rr.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200: %s", rr.Code, rr.Body.String())
	}
	u, ok := fs.usersByToken["lichess:magnus"]
	if !ok || u.Username != "carlsen" || u.Picture != "" {
		t.Fatalf("stored user = %+v", u)
	}
	if findCookie(rr, auth.SessionCookieName) == nil {
		t.Fatal("expected a session cookie")
	}
}

func TestLichessLogin_ExistingUserLogsIn(t *testing.T) {
	fs := newFakeStore()
	seedUser(t, fs, domain.User{TokenID: "lichess:magnus", Username: "carlsen"})
	stubLichess(t, &auth.LichessAccount{ID: "magnus", Username: "Magnus"}, nil)

	rr := httptest.NewRecorder()
	LichessLogin(fs)(rr, newJSONRequest("POST", "/login/lichess", `{"accessToken":"lip_x"}`))

	if rr.Code != http.StatusOK || findCookie(rr, auth.SessionCookieName) == nil {
		t.Fatalf("status = %d, want 200 with a session", rr.Code)
	}
}

func TestLichessLogin_InvalidToken(t *testing.T) {
	fs := newFakeStore()
	stubLichess(t, nil, errors.New("401"))

	rr := httptest.NewRecorder()
	LichessLogin(fs)(rr, newJSONRequest("POST", "/login/lichess", `{"accessToken":"bad"}`))
	if rr.Code != http.StatusUnauthorized {
		t.Fatalf("status = %d, want 401", rr.Code)
	}
}

func TestLichessLogin_MissingToken(t *testing.T) {
	rr := httptest.NewRecorder()
	LichessLogin(newFakeStore())(rr, newJSONRequest("POST", "/login/lichess", `{}`))
	if rr.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want 400", rr.Code)
	}
}
