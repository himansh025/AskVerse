package com.example.Quora.controllers;

import com.example.Quora.models.*;
import com.example.Quora.repository.UserRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api/v1/community")
@RequiredArgsConstructor
@Transactional
public class CommunityController {
    private final EntityManager db;
    private final UserRepository users;

    record Votes(List<Long> questions, List<Long> answers, List<Long> following) {}

    @GetMapping
    public Votes activity(Principal principal) {
        User me = users.findUserByEmail(principal.getName()).orElseThrow();
        return new Votes(
                db.createQuery("select q.id from Question q join q.voters u where u=:me", Long.class)
                        .setParameter("me", me).getResultList(),
                db.createQuery("select a.id from Answer a join a.likedBy u where u=:me", Long.class)
                        .setParameter("me", me).getResultList(),
                me.getFollowing().stream().map(User::getId).toList());
    }

    @PutMapping("/{kind}/{id}")
    public ResponseEntity<Integer> setVote(Principal principal, @PathVariable String kind,
            @PathVariable Long id, @RequestParam boolean enabled) {
        User me = users.findUserByEmail(principal.getName()).orElseThrow();
        Set<User> voters;
        User member = me;
        switch (kind) {
            case "questions" -> {
                Question q = db.find(Question.class, id, LockModeType.PESSIMISTIC_WRITE);
                if (q == null) return ResponseEntity.notFound().build();
                voters = q.getVoters();
            }
            case "answers" -> {
                Answer a = db.find(Answer.class, id, LockModeType.PESSIMISTIC_WRITE);
                if (a == null) return ResponseEntity.notFound().build();
                voters = a.getLikedBy();
            }
            case "following" -> {
                if (id.equals(me.getId())) return ResponseEntity.badRequest().build();
                db.lock(me, LockModeType.PESSIMISTIC_WRITE);
                member = db.find(User.class, id);
                if (member == null) return ResponseEntity.notFound().build();
                voters = me.getFollowing();
            }
            default -> { return ResponseEntity.badRequest().build(); }
        }
        if (enabled) voters.add(member);
        else voters.remove(member);
        return ResponseEntity.ok(voters.size());
    }

    @PutMapping("/accept/{questionId}/{answerId}")
    public ResponseEntity<Void> accept(Principal principal, @PathVariable Long questionId,
            @PathVariable Long answerId, @RequestParam boolean enabled) {
        Question q = db.find(Question.class, questionId, LockModeType.PESSIMISTIC_WRITE);
        if (q == null) return ResponseEntity.notFound().build();
        if (!q.getUser().getEmail().equals(principal.getName())) return ResponseEntity.status(403).build();
        Answer a = db.find(Answer.class, answerId);
        if (a == null || a.getQuestion() == null || !a.getQuestion().getId().equals(questionId))
            return ResponseEntity.badRequest().build();
        if (enabled || answerId.equals(q.getAcceptedAnswerId()))
            q.setAcceptedAnswerId(enabled ? answerId : null);
        return ResponseEntity.noContent().build();
    }
}
