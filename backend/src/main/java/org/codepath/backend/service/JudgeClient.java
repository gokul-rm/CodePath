package org.codepath.backend.service;

import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.http.MediaType;
import static org.springframework.http.HttpStatus.*;
import com.fasterxml.jackson.databind.JsonNode;

@Component
public class JudgeClient {
    private final RestClient client;
    private final String url;
    private static final Map<String,Integer> LANGUAGES=Map.of("Java",62,"Python",71,"C++",54,"JavaScript",63);
    public JudgeClient(@Value("${codepath.judge}") String url,@Value("${codepath.judge-key}") String key) {
        this.url=url.replaceAll("/+$","");
        var factory=new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(3500); factory.setReadTimeout(15000);
        var builder=RestClient.builder().requestFactory(factory);
        if(!key.isBlank())builder.defaultHeader("X-Auth-Token",key);
        client=builder.build();
    }
    public boolean enabled(){return url.startsWith("https://");}
    public record Check(int number, boolean passed, String detail) {}
    public List<Check> check(Bank.Exercise task,String code,String language) {
        if(!enabled())throw new ResponseStatusException(SERVICE_UNAVAILABLE,"No isolated runner configured.");
        if(code==null||code.isBlank()||language==null||!LANGUAGES.containsKey(language))
            throw new ResponseStatusException(BAD_REQUEST,"Choose a language and enter your solution.");
        var results=new ArrayList<Check>();
        try {
            for(var example:task.cases()){
                var request=Map.of("language_id", LANGUAGES.get(language),"source_code",code,
                        "stdin",example.get(0)+"\n","expected_output",example.get(1)+"\n","cpu_time_limit",2,"enable_network",false);
                var reply=client.post().uri(url+"/submissions?base64_encoded=false&wait=true")
                        .contentType(MediaType.APPLICATION_JSON).body(request).retrieve().body(JsonNode.class);
                int status=reply==null?0:reply.path("status").path("id").asInt();
                if(status<3||status>=13)throw new ResponseStatusException(BAD_GATEWAY,"Runner unavailable. No grade recorded.");
                results.add(new Check(results.size()+1,status==3,reply.path("status").path("description").asText()));
            }
        } catch(RestClientException e){throw new ResponseStatusException(BAD_GATEWAY,"Runner unavailable. No grade recorded.");}
        return results;
    }
}
