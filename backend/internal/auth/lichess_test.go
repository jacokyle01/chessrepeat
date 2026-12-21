package auth

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
)

func withLichess(t *testing.T, h http.HandlerFunc) {
	t.Helper()
	srv := httptest.NewServer(h)
	prev := LichessBaseURL
	LichessBaseURL = srv.URL
	t.Cleanup(func() { LichessBaseURL = prev; srv.Close() })
}

func TestVerifyLichessToken_OK(t *testing.T) {
	withLichess(t, func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/api/account" || r.Header.Get("Authorization") != "Bearer lip_good" {
			w.WriteHeader(http.StatusUnauthorized)
			return
		}
		w.Write([]byte(`{"id":"magnus","username":"Magnus"}`))
	})
	acct, err := VerifyLichessToken(context.Background(), "lip_good")
	if err != nil || acct.ID != "magnus" || acct.Username != "Magnus" {
		t.Fatalf("got %+v, %v", acct, err)
	}
}

func TestVerifyLichessToken_Rejected(t *testing.T) {
	withLichess(t, func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusUnauthorized)
	})
	if _, err := VerifyLichessToken(context.Background(), "lip_bad"); err == nil {
		t.Fatal("expected an error")
	}
}

func TestVerifyLichessToken_NoID(t *testing.T) {
	withLichess(t, func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte(`{}`))
	})
	if _, err := VerifyLichessToken(context.Background(), "lip_x"); err == nil {
		t.Fatal("expected an error")
	}
}
