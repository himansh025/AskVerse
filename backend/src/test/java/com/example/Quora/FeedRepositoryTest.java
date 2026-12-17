package com.example.Quora;

import com.example.Quora.models.Answer;
import com.example.Quora.controllers.CommunityController;
import com.example.Quora.repository.UserRepository;
import com.example.Quora.models.Question;
import com.example.Quora.models.User;
import com.example.Quora.repository.QuestionRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;
import org.springframework.data.domain.PageRequest;

import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:feed;NON_KEYWORDS=USER;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa", "spring.datasource.password=",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class FeedRepositoryTest {
    @Autowired TestEntityManager db;
    @Autowired QuestionRepository questions;
    @Autowired UserRepository users;

    @Test
    void bothFeedsReturnNewestFirstWithCountsForEachQuestion() {
        User author = new User();
        author.setName("Lee");
        author.setUsername("lee");
        author.setEmail("lee@example.org");
        author.setPassword("fixture");
        db.persist(author);
        Question first = post(author, "First");
        Question second = post(author, "Second");
        for (int i = 0; i < 2; i++) {
            Answer answer = new Answer();
            answer.setUser(author);
            answer.setContent("Reply " + i);
            answer.setQuestion(first);
            db.persist(answer);
        }
        CommunityController api = new CommunityController(db.getEntityManager(), users);
        java.security.Principal lee = author::getEmail;
        Long answerId = db.getEntityManager().createQuery("select min(a.id) from Answer a", Long.class).getSingleResult();
        assertThat(api.setVote(lee, "questions", first.getId(), true).getBody()).isEqualTo(1);
        assertThat(api.setVote(lee, "questions", first.getId(), true).getBody()).isEqualTo(1);
        assertThat(api.setVote(lee, "answers", answerId, true).getBody()).isEqualTo(1);
        assertThat(api.accept(() -> "other@example.org", first.getId(), answerId, true).getStatusCode().value()).isEqualTo(403);
        assertThat(api.accept(lee, second.getId(), answerId, true).getStatusCode().value()).isEqualTo(400);
        assertThat(api.accept(lee, first.getId(), answerId, true).getStatusCode().value()).isEqualTo(204);
        db.flush();
        db.clear();
        assertThat(questions.findById(first.getId()).orElseThrow().getAcceptedAnswerId()).isEqualTo(answerId);
        db.clear();
        assertThat(questions.findAllWithUserAndTags(PageRequest.of(0, 2)).getContent())
                .extracting(Question::getAnswerCount).containsExactly(0L, 2L);
        assertThat(questions.findWithUserAndTags(Set.of(first.getId(), second.getId())))
                .extracting(Question::getAnswerCount).containsExactly(0L, 2L);
    }

    private Question post(User user, String title) {
        Question question = new Question();
        question.setUser(user);
        question.setTitle(title);
        question.setContent(title);
        return db.persist(question);
    }
}
