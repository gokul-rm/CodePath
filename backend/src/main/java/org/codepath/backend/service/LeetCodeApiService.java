package org.codepath.backend.service;

import org.codepath.backend.entity.*;
import org.codepath.backend.repository.LeetCodeProfileRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.client.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.http.MediaType;
import static org.springframework.http.HttpStatus.*;
import com.fasterxml.jackson.databind.JsonNode;
import java.util.*;
import java.time.*;

@Service
public class LeetCodeApiService {
    private final LeetCodeProfileRepository profiles;
    private final Clock clock;
    private final RestClient client;
    public LeetCodeApiService(LeetCodeProfileRepository profiles,Clock clock){
        this.profiles=profiles; this.clock=clock;
        var settings=new SimpleClientHttpRequestFactory();
        settings.setConnectTimeout(4000); settings.setReadTimeout(7000);
        client=RestClient.builder().requestFactory(settings).build();
    }
    public LeetCodeProfile profile(User user){
        return profiles.findByUserId(user.getId()).orElseThrow(()->new ResponseStatusException(NOT_FOUND,"No connected profile."));
    }
    public LeetCodeProfile connect(User user,String username) {
        String query="query profile($username: String!) { matchedUser(username: $username) { username submitStats { acSubmissionNum { difficulty count } } } }";
        JsonNode response;
        try {
            response=client.post().uri("https://leetcode.com/graphql").contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("query",query,"variables",Map.of("username",username))).retrieve().body(JsonNode.class);
        } catch(RestClientException e) { throw failure(); }
        var counts=parse(response);
        var profile=profiles.findByUserId(user.getId()).orElseGet(LeetCodeProfile::new);
        profile.setUser(user); profile.setLeetcodeUsername(username); profile.setSynced(clock.instant());
        profile.setTotalSolved(counts.get("All")); profile.setEasySolved(counts.get("Easy"));
        profile.setMediumSolved(counts.get("Medium")); profile.setHardSolved(counts.get("Hard"));
        return profiles.save(profile);
    }
    private static ResponseStatusException failure(){
        return new ResponseStatusException(BAD_GATEWAY,"LeetCode could not return complete counts. Your saved profile is unchanged.");
    }
    public static Map<String,Integer> parse(JsonNode response){
        if(response==null||response.hasNonNull("errors")) throw failure();
        var match=response.path("data").path("matchedUser");
        if(match.isNull()) throw new ResponseStatusException(NOT_FOUND,"LeetCode username not found.");
        var counts=new HashMap<String,Integer>();
        for(var n:match.path("submitStats").path("acSubmissionNum")){
            var value=n.path("count");
            if(!value.isIntegralNumber()||!value.canConvertToInt()||value.asInt()<0)throw failure();
            counts.put(n.path("difficulty").asText(),value.asInt());
        }
        if(!counts.keySet().containsAll(List.of("All","Easy","Medium","Hard")))throw failure();
        return counts;
    }
}
