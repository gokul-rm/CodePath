package org.codepath.backend.service;

import org.codepath.backend.entity.*;
import org.codepath.backend.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;
import java.time.*;
import java.util.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.core.JsonProcessingException;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;
import org.codepath.backend.service.PublicProgress.*;

@Service @RequiredArgsConstructor
public class StudySync {
    public record Visit(String slug,String day,long started,List<String> baseline) {}
    public record Feed(String handle,Stats counts,List<Event> events,Map<String,Integer> skills,
                       long checkedAt,String provider,String zone,Map<String,Visit> visits) {}
    private final StudyProfileRepository journals;
    private final LeetCodeProfileRepository profiles;
    private final UserRepository users;
    private final ObjectMapper json;
    private final Clock clock;

    private Feed read(StudyProfile row){
        if(row==null||row.getStudyJson()==null)return null;
        try{return json.readValue(row.getStudyJson(),Feed.class);}
        catch(JsonProcessingException e){throw new IllegalStateException("Unable to load saved progress.",e);}
    }
    private Feed write(StudyProfile row,Feed data){
        try{row.setStudyJson(json.writeValueAsString(data));}
        catch(JsonProcessingException e){throw new IllegalStateException("Unable to store progress.",e);}
        journals.save(row);
        return data;
    }
    public Feed current(Long userId){return read(journals.findById(userId).orElse(null));}
    public static boolean same(Feed feed,String handle){return feed!=null&&feed.handle().equalsIgnoreCase(handle);}

    @Transactional
    public Feed apply(User owner,Snapshot snapshot,String company,boolean connecting) {
        var row=journals.findByUserId(owner.getId()).orElseGet(StudyProfile::new);
        row.setUserId(owner.getId());
        var old=read(row);
        boolean keep=same(old,snapshot.handle());
        if(!connecting&&!keep)throw new ResponseStatusException(CONFLICT,"Linked profile changed. Refresh this page.");
        var events=new LinkedHashMap<String,Event>();
        if(keep)old.events().forEach(e->events.put(e.key(),e));
        snapshot.events().forEach(e->events.put(e.key(),e));
        List<Event> sorted=events.values().stream().sorted(Comparator.comparingLong(Event::at).reversed()).limit(20000).toList();
        var skills=keep&&snapshot.skills().isEmpty()?old.skills():snapshot.skills();
        var visits=keep?old.visits():new HashMap<String,Visit>();
        var counts=snapshot.counts()!=null?snapshot.counts():old.counts();
        String provider=snapshot.counts()==null?"Activity only":snapshot.provider();
        var fresh=new Feed(snapshot.handle(),counts,sorted,skills,clock.millis(),provider,clock.getZone().getId(),visits);
        var user=users.findById(owner.getId()).orElseThrow();
        if(connecting&&company!=null)user.setCompany(company);
        var p=profiles.findByUserId(owner.getId()).orElseGet(LeetCodeProfile::new);
        p.setUser(user); p.setLeetcodeUsername(fresh.handle()); p.setSynced(clock.instant());
        p.setTotalSolved(counts.total());p.setEasySolved(counts.easy());
        p.setMediumSolved(counts.medium());p.setHardSolved(counts.hard());
        profiles.save(p);
        return write(row,fresh);
    }
    @Transactional
    public Visit open(User user,String handle,String slug){
        var row=journals.findByUserId(user.getId()).orElseThrow(()->new ResponseStatusException(NOT_FOUND,"Connect a profile first."));
        var feed=read(row);
        if(!same(feed,handle))throw new ResponseStatusException(CONFLICT,"Profile changed. Reload before practising.");
        String day=LocalDate.now(clock).toString();
        var visits=feed.visits();
        visits.values().removeIf(v->!v.day().equals(day));
        if(visits.containsKey(slug))return visits.get(slug);
        if(visits.size()>=250)throw new ResponseStatusException(TOO_MANY_REQUESTS,"Daily tracking limit reached.");
        var baseline=feed.events().stream().filter(e->e.slug().equals(slug)).map(Event::key).toList();
        var visit=new Visit(slug,day,clock.millis(),baseline);
        visits.put(slug,visit);
        write(row,feed);
        return visit;
    }
}
