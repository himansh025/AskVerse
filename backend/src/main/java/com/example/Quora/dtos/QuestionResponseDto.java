package com.example.Quora.dtos;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Set;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class QuestionResponseDto {
    private Long id;
    private String title;
    private long answerCount;
    private Long acceptedAnswerId;
    private Long authorId;
    private int voteCount;
    private String content;
    private String username;
    private Set<String> tags;
}