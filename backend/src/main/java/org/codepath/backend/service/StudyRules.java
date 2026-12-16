package org.codepath.backend.service;

import java.util.*;
import java.time.LocalDate;
import org.codepath.backend.entity.*;
import static java.util.Comparator.comparing;

public final class StudyRules {
    private StudyRules() {}
    public static final List<Integer> INTERVALS = List.of(1,3,7,15,30,60);
    public static int nextStage(int stage, String result, int hints) {
        if (hints > 0) return 0;
        return switch(result) {
            case "Remembered" -> Math.min(5, stage + 1);
            case "Partial" -> Math.max(0,stage - 1);
            default -> 0;
        };
    }
    public record Pick(int index, String title, String topic, String reason) {}
    public static Pick pick(List<Bank.Exercise> tasks, LocalDate day, User user,
                            List<Problem> problems, List<Review> reviews, List<Attempt> attempts) {
        // Stable order makes it possible to explain the exact recommendation.
        Map<String,String> priorities = new LinkedHashMap<>();
        problems.stream().filter(p -> !p.getNextReview().isAfter(day)).sorted(comparing(Problem::getNextReview))
                .forEach(p -> priorities.putIfAbsent(p.getTopic(), "A review is due in this topic."));
        var evidence = new LinkedHashMap<String, int[]>();
        for (var r : reviews) {
            var counts=evidence.computeIfAbsent(r.getTopic(), t->new int[2]);
            if ("Remembered".equals(r.getOutcome()) && r.getHints()==0) counts[0]++;
            counts[1]++;
        }
        for (var a : attempts) {
            var counts=evidence.computeIfAbsent(a.getTopic(), t->new int[2]);
            counts[0]+=a.getScore(); counts[1]+=a.getTotal();
        }
        evidence.forEach((name,counts)->{
            int threshold = "Graphs".equals(name) ? 30 : 40;
            if (100*counts[0]<threshold*counts[1]) priorities.putIfAbsent(name,"Your accuracy here is below "+threshold+"%.");
        });
        reviews.stream().filter(r -> !"Remembered".equals(r.getOutcome()) && !r.getDay().isBefore(day.minusDays(7)))
                .forEach(r->priorities.putIfAbsent(r.getTopic(),"You needed help in a recent review."));
        if (user.getFocus()!=null) priorities.putIfAbsent(user.getFocus(),"This matches your interview focus.");
        for (var entry : priorities.entrySet()) {
            for (int i=0;i<tasks.size();i++) {
                var t=tasks.get(i);
                if(t.topic().equals(entry.getKey())) return new Pick(i,t.title(),t.topic(),entry.getValue());
            }
        }
        int i = Math.floorMod(day.toEpochDay(), tasks.size());
        var task=tasks.get(i);
        return new Pick(i,task.title(),task.topic(),"A rotating fundamentals exercise for today.");
    }
}
