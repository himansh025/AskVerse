package com.example.Quora;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:auth;NON_KEYWORDS=USER;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa", "spring.datasource.password=",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=create-drop", "server.port=0",
        "app.cors.local-origins=http://localhost", "app.cors.production-origins=http://localhost",
        "spring.jwt.secret=in-memory-authentication-test-key-only-12345"
})
@AutoConfigureMockMvc
class AskverseApplicationTests {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    @Test
    void loginDistinguishesConflictsAndBadCredentialsAndRestoresProfile() throws Exception {
        String body = """
                {"name":"Maya","username":"maya","email":"maya@example.org","password":"testing123"}
                """;
        String users = "/api/v1/users/";
        mvc.perform(post(users + "signup").contentType("application/json").content(body))
                .andExpect(status().isCreated());
        mvc.perform(post(users + "signup").contentType("application/json").content(body))
                .andExpect(status().isConflict());
        mvc.perform(post(users + "signin").contentType("application/json").content(body.replace("testing123","invalid")))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.success").value(false));
        String result = mvc.perform(post(users + "signin").contentType("application/json").content(body))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String token = json.readTree(result).at("/data/token").asText();
        mvc.perform(get(users + "me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.username").value("maya"));
    }
}
