package room

import (
	"errors"
	"strconv"
	"testing"
)

func BenchmarkUnchangedPresence(b *testing.B) {
	s := NewState("bench")
	for i := 0; i < 10; i++ {
		id := "member-" + strconv.Itoa(i)
		if _, err := s.Apply(Event{Type: EventJoin, PlayerID: id, PlayerName: id}); err != nil {
			b.Fatal(err)
		}
	}
	event := Event{Type: EventPresence, PlayerID: "member-0"}
	b.ReportAllocs()
	for b.Loop() {
		if _, err := s.Apply(event); err != nil {
			b.Fatal(err)
		}
	}
}

func TestUnchangedPresenceConsumesSequenceWithoutBroadcast(t *testing.T) {
	for _, spectator := range []bool{false, true} {
		s := NewState("presence")
		if _, err := s.Apply(Event{Type: EventJoin, PlayerID: "alice", PlayerName: "Alice", Spectator: spectator}); err != nil {
			t.Fatal(err)
		}
		event := Event{Type: EventPresence, PlayerID: "alice", ClientSequence: 1}
		if msg, err := s.Apply(event); err != nil || msg != nil {
			t.Fatalf("unchanged presence: %v, %v", msg, err)
		}
		event.AFK = true
		if _, err := s.Apply(event); !errors.Is(err, ErrDuplicateClientEvent) {
			t.Fatalf("sequence was not recorded: %v", err)
		}
		event.ClientSequence++
		if msg, err := s.Apply(event); err != nil || msg == nil || msg.State == nil {
			t.Fatalf("missing AFK update: %v", err)
		}
	}
}
