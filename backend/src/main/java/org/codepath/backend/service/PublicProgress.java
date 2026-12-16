package org.codepath.backend.service;

import java.time.*;
import java.util.*;
import java.util.stream.Stream;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Component
public class PublicProgress {
    public record Event(String slug,String title,long at,boolean ok,String key) {}
    public record Stats(int total,int easy,int medium,int hard) {}
    public record Snapshot(String handle,Stats counts,List<Event> events,Map<String,Integer> skills,String provider) {}
    private final RestClient client;
    private final Clock clock;
    private static final String ALFA="https://alfa-leetcode-api.onrender.com/";
    private static final String PROFILE="https://leetcode-api-faisalshohag.vercel.app/";

    public PublicProgress(Clock clock) {
        this.clock=clock;
        var cfg=new SimpleClientHttpRequestFactory();
        cfg.setConnectTimeout(4000);
        cfg.setReadTimeout(8000);
        client=RestClient.builder().requestFactory(cfg).build();
    }
    private JsonNode read(String url) {
        try { return client.get().uri(url).retrieve().body(JsonNode.class); }
        catch(org.springframework.web.client.RestClientException e) { return null; }
    }
    public static Stats counts(JsonNode data) {
        if(data==null||data.hasNonNull("error")||data.hasNonNull("errors"))return null;
        int total=data.path("totalSolved").asInt(data.path("solvedProblem").asInt(-1));
        int easy=data.path("easySolved").asInt(-1), med=data.path("mediumSolved").asInt(-1), hard=data.path("hardSolved").asInt(-1);
        if(Math.min(easy,Math.min(med,hard))<0||total<0||total!=easy+med+hard)return null;
        return new Stats(total,easy,med,hard);
    }
    public static List<Event> parseEvents(JsonNode data,boolean acceptedList,long now) {
        if(data==null)return List.of();
        var rows=data.isArray()?data:Stream.of("recentSubmissions","submission","submissions","acSubmission","recentAcSubmissionList")
                .map(data::path).filter(JsonNode::isArray).findFirst().orElse(null);
        if(rows==null)return List.of();
        List<Event> result=new ArrayList<>();
        for(JsonNode row:rows) {
            var slug=row.path("titleSlug").asText("");
            long at=row.path("timestamp").asLong(0);
            if(at<100000000000L)at*=1000;
            if(!slug.matches("[a-z0-9-]{1,180}")||at<1000000000000L||at>now)continue;
            String status=row.path("statusDisplay").asText("").trim().toLowerCase(Locale.ROOT);
            boolean ok=status.equals("accepted")||status.equals("ac")||(acceptedList&&status.isBlank());
            if(!ok&&!Set.of("wrong answer","time limit exceeded","runtime error","memory limit exceeded","compile error","output limit exceeded").contains(status))continue;
            result.add(new Event(slug,row.path("title").asText(slug),at,ok,slug+"@"+at+":"+ok));
        }
        return result;
    }
    public static Map<String,Integer> tags(JsonNode data) {
        var values=new LinkedHashMap<String,Integer>();
        if(data==null)return values;
        var tags=data.findValue("tagProblemCounts");
        if(tags==null)tags=data;
        for(JsonNode t:tags.findParents("tagName")){
            String topic=t.path("tagName").asText("");
            int count=t.path("problemsSolved").asInt(-1);
            if(!topic.isBlank()&&count>=0) values.put(topic,count);
        }
        return values;
    }
    public Snapshot fetch(String handle,boolean full) {return fetch(handle,full,false);}
    public Snapshot fetch(String handle,boolean full,boolean tracking) {
        JsonNode profile=read(PROFILE+handle);
        Stats stats=counts(profile);
        var events=new ArrayList<>(parseEvents(profile,false,clock.millis()));
        String provider="LeetCode Stats";
        if(stats==null){
            profile=read(ALFA+handle+"/solved");
            stats=counts(profile); provider="Alfa";
            if(stats==null)throw new ResponseStatusException(BAD_GATEWAY,"No public profile returned. Check the username or retry when the provider is available.");
        }
        if(profile.hasNonNull("username")&&!profile.path("username").asText().equalsIgnoreCase(handle))
            throw new ResponseStatusException(BAD_GATEWAY,"The profile response belongs to a different username.");
        if(full||tracking||events.isEmpty()){
            var ac=read(ALFA+handle+"/acSubmission");
            events.addAll(parseEvents(ac,true,clock.millis()));
            if(ac!=null&&!provider.equals("Alfa"))provider+=" + Alfa";
        }
        if(!full&&events.isEmpty()&&stats.total()>0)
            throw new ResponseStatusException(BAD_GATEWAY,"No recent submission feed returned. Progress is still pending.");
        return new Snapshot(handle,stats,events,full?tags(read(ALFA+handle+"/skill")):Map.of(),provider);
    }
}
