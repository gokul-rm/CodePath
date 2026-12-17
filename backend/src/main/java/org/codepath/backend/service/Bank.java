package org.codepath.backend.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import java.util.*;
import java.io.IOException;

@Component
public class Bank {
    public record Question(String prompt, List<String> options, int answer, String explanation, String followUp) {}
    public record Exercise(String title,String topic,String prompt,List<List<String>> cases,String tip) {}
    public record Item(String topic, Question question) {}
    private static final List<String> TOPICS = List.of("DSA","SQL","Java","OOP","Systems");
    private final ObjectMapper mapper;
    public List<Item> round(String kind, long completed) {
        boolean mixed = "Mock".equals(kind);
        List<Item> items = new ArrayList<>();
        for (int i = 0; i < TOPICS.size(); i++) {
            String topic = mixed ? TOPICS.get(i) : kind;
            var pool = quizzes.get(topic);
            long cursor = mixed ? completed + 3*i : completed*5 + i;
            var q = pool.get((int)(cursor % pool.size()));
            var options = new ArrayList<>(q.options());
            Collections.shuffle(options);
            int answer = options.indexOf(q.options().get(q.answer()));
            items.add(new Item(topic, new Question(q.prompt(), options, answer, q.explanation(), q.followUp())));
        }
        Collections.shuffle(items);
        return items;
    }
    // Store the exact round privately so a restart or bank update cannot change grading.
    public String snapshot(List<Item> items) {
        try { return mapper.writeValueAsString(items); }
        catch (IOException e) { throw new IllegalStateException("Cannot save round", e); }
    }
    public List<Item> restore(String json) {
        try { return mapper.readValue(json, new TypeReference<List<Item>>(){}); }
        catch (IOException e) { throw new IllegalStateException("Cannot restore round", e); }
    }
    final Map<String,List<Question>> quizzes;
    final List<Exercise> tasks;
    public Bank(ObjectMapper mapper) throws IOException {
        this.mapper = mapper;
        try (var q=new ClassPathResource("questions.json").getInputStream();
             var c=new ClassPathResource("coding.json").getInputStream()) {
            quizzes=mapper.readValue(q,new TypeReference<>(){});
            tasks=mapper.readValue(c,new TypeReference<>(){});
        }
    }
}
