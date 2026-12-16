package org.codepath.backend.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import java.util.*;
import java.io.IOException;

@Component
public class Bank {
    public record Question(String prompt, List<String> options, int answer, String explanation) {}
    public record Exercise(String title,String topic,String prompt,List<List<String>> cases,String tip) {}
    final Map<String,List<Question>> quizzes;
    final List<Exercise> tasks;
    public Bank(ObjectMapper mapper) throws IOException {
        try (var q=new ClassPathResource("questions.json").getInputStream();
             var c=new ClassPathResource("coding.json").getInputStream()) {
            quizzes=mapper.readValue(q,new TypeReference<>(){});
            tasks=mapper.readValue(c,new TypeReference<>(){});
        }
    }
}
