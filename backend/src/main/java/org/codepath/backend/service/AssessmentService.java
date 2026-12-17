package org.codepath.backend.service;

import lombok.RequiredArgsConstructor;
import org.codepath.backend.dto.Requests.Submit;
import org.codepath.backend.entity.*;
import org.codepath.backend.repository.AttemptRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;
import java.time.*;
import java.util.*;

@Service @RequiredArgsConstructor
public class AssessmentService {
    private final Bank bank;
    private final JudgeClient judge;
    private final AttemptRepository attempts;
    private final StudyService study;
    private final Clock clock;
    private int limit(String kind) { return "Daily".equals(kind)?1200:"Mock".equals(kind)?600:300; }
    public record Prompt(String prompt,List<String> options,String topic) {}
    public record ExerciseView(String title,String topic,String prompt,List<String> example) {}
    public record Session(Long id,String kind,int seconds,List<Prompt> questions,ExerciseView exercise) {}
    public record Feedback(int answer,String explanation,String followUp) {}
    public record Grade(int score,int total,List<Feedback> feedback,List<JudgeClient.Check> checks,String tip) {}
    public Session start(User user,String kind) {
        var a=new Attempt();
        a.setUser(user); a.setKind(kind); a.setDay(LocalDate.now(clock));
        List<Prompt> questions = List.of();
        if (!"Daily".equals(kind)) {
            var round = bank.round(kind, attempts.countByUserIdAndKindAndFinishedTrue(user.getId(),kind));
            a.setSubmission(bank.snapshot(round));
            questions = round.stream().map(item -> new Prompt(item.question().prompt(),
                    item.question().options(), item.topic())).toList();
        }
        ExerciseView task=null;
        a.setTopic(kind);
        if("Daily".equals(kind)){
            var pick=study.workspace(user).daily();
            var exercise=bank.tasks.get(pick.index());
            a.setExercise(pick.title()); a.setTopic(pick.topic());
            task=new ExerciseView(pick.title(),pick.topic(),exercise.prompt(),exercise.cases().get(0));
        }
        a.setStarted(clock.instant());
        return new Session(attempts.save(a).getId(),kind,limit(kind),questions,task);
    }
    @Transactional
    public Grade grade(User user,Long id,Submit input) {
        var a=attempts.findByIdAndUserId(id,user.getId()).orElseThrow(()->new ResponseStatusException(NOT_FOUND,"No session found."));
        if(a.isFinished())throw new ResponseStatusException(CONFLICT,"Already graded.");
        int elapsed=(int)Duration.between(a.getStarted(),clock.instant()).getSeconds();
        if(elapsed>limit(a.getKind())+5)throw new ResponseStatusException(CONFLICT,"Time expired. Start another session.");
        int score=0;
        List<Feedback> feedback=new ArrayList<>();
        List<JudgeClient.Check> checks=List.of();
        String tip=null;
        if("Daily".equals(a.getKind())){
            var task=bank.tasks.stream().filter(x->x.title().equals(a.getExercise())).findFirst().orElseThrow();
            checks=judge.check(task,input.code(),input.language());
            a.setSubmission(input.code()); a.setLanguage(input.language()); tip=task.tip();
            score=(int)checks.stream().filter(JudgeClient.Check::passed).count();
        } else {
            if (a.getSubmission() == null) throw new ResponseStatusException(CONFLICT,"This round has changed. Please restart.");
            var qs=bank.restore(a.getSubmission());
            if(input.answers()==null||input.answers().size()!=qs.size())throw new ResponseStatusException(BAD_REQUEST,"Check the answer count.");
            for(int i=0;i<qs.size();i++){
                var q=qs.get(i).question();
                if(input.answers().get(i)<-1 || input.answers().get(i)>=q.options().size())
                    throw new ResponseStatusException(BAD_REQUEST,"Invalid answer.");
                if(input.answers().get(i)==q.answer())score++;
                feedback.add(new Feedback(q.answer(),q.explanation(),q.followUp()));
            }
        }
        if (!"Daily".equals(a.getKind())) a.setSubmission(null);
        a.setScore(score); a.setTotal(feedback.size()+checks.size()); a.setFinished(true); a.setSeconds(elapsed);
        a.setDay(LocalDate.now(clock));
        attempts.save(a);
        return new Grade(score,a.getTotal(),feedback,checks,tip);
    }
}
