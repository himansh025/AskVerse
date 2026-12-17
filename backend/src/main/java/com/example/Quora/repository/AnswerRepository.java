package com.example.Quora.repository;

import com.example.Quora.models.Answer;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface AnswerRepository extends JpaRepository<Answer, Long> {
    @org.springframework.data.jpa.repository.Query("""
        select a from Answer a join a.question q
        where q.id = :questionId
        order by case when a.id = q.acceptedAnswerId then 0 else 1 end, a.id desc
    """)
    Page<Answer> findByQuestionId(@Param("questionId") Long questionId, Pageable pageable);
}