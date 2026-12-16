package org.codepath.backend.service;

import lombok.RequiredArgsConstructor;
import org.codepath.backend.dto.Requests.*;
import org.codepath.backend.entity.*;
import org.codepath.backend.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;
import java.time.*;
import java.util.*;

@Service @RequiredArgsConstructor
public class StudyService {
    private final ProblemRepository problems;
    private final ReviewRepository reviews;
    private final AttemptRepository attempts;
    private final LeetCodeProfileRepository profiles;
    private final Bank bank;
    private final StudySync sync;
    private final JudgeClient judge;
    private final Clock clock;

    public record Workspace(User user, List<Problem> problems, List<Review> reviews, List<Attempt> attempts,
                            LeetCodeProfile leetcode, LocalDate day, boolean runner, StudyRules.Pick daily, StudySync.Feed feed) {}
    @Transactional(readOnly = true)
    public Workspace workspace(User user) {
        var id=user.getId();
        var day=LocalDate.now(clock);
        var library=problems.findByUserIdOrderByIdDesc(id);
        var history=reviews.findByUserIdOrderByIdDesc(id);
        var finished=attempts.findByUserIdAndFinishedTrueOrderByIdDesc(id);
        return new Workspace(user,library,history,finished,profiles.findByUserId(id).orElse(null),day,
                judge.enabled(),StudyRules.pick(bank.tasks,day,user,library,history,finished),sync.current(id));
    }
    private Problem owned(User user,Long id) {
        return problems.findByIdAndUserId(id,user.getId())
                .orElseThrow(()->new ResponseStatusException(NOT_FOUND,"Problem not found."));
    }
    @Transactional
    public Problem save(User user, Long id, Entry e) {
        if (e.solvedOn().isAfter(LocalDate.now(clock))) throw new ResponseStatusException(BAD_REQUEST,"Choose a past date or today.");
        var p = id==null?new Problem():owned(user,id);
        if(id==null||(!e.solvedOn().equals(p.getSolvedOn())&&p.getNextReview().equals(p.getSolvedOn().plusDays(1))))
            p.setNextReview(e.solvedOn().plusDays(1));
        p.setUser(user); p.setSolvedOn(e.solvedOn()); p.setTitle(e.title().trim()); p.setUrl(e.url());
        p.setDifficulty(e.difficulty()); p.setTopic(e.topic()); p.setPattern(e.pattern()); p.setNotes(e.notes());
        p.setApproach(e.approach()); p.setTimeComplexity(e.timeComplexity()); p.setSpaceComplexity(e.spaceComplexity());
        p.setBookmarked(e.bookmarked()); p.setLanguage(e.language());
        return problems.save(p);
    }
    @Transactional public void batch(User u, List<Entry> entries) {
        if(entries.isEmpty()||entries.size()>200||entries.contains(null))
            throw new ResponseStatusException(BAD_REQUEST,"Import 1 to 200 problems.");
        for(var entry:entries) save(u,null,entry);
    }
    @Transactional public void remove(User u, Long id) { problems.delete(owned(u,id)); }
    @Transactional public Review review(User u,Long id,Recall input) {
        var p=owned(u,id);
        var r=new Review();
        var day=LocalDate.now(clock);
        String result=input.hints()>0&&"Remembered".equals(input.outcome())?"Hinted":input.outcome();
        r.setUser(u); r.setProblemId(id); r.setTopic(p.getTopic()); r.setDay(day); r.setOutcome(result);
        r.setConfidence(input.confidence()); r.setSeconds(input.seconds()); r.setHints(input.hints());
        int stage=StudyRules.nextStage(p.getStage(),result,input.hints());
        p.setStage(stage); p.setNextReview(day.plusDays(StudyRules.INTERVALS.get(stage)));
        return reviews.save(r);
    }
}
