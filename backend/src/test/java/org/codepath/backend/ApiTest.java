package org.codepath.backend;

import org.codepath.backend.service.*;
import org.codepath.backend.service.PublicProgress.*;
import java.util.List;
import java.util.Map;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import static org.mockito.Mockito.when;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.http.MediaType;
import com.fasterxml.jackson.databind.*;
import static org.assertj.core.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties={"spring.datasource.url=jdbc:h2:mem:prep;MODE=MySQL;DB_CLOSE_DELAY=-1",
    "spring.datasource.username=sa","spring.datasource.password=",
    "codepath.secret=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=","codepath.judge="})
@AutoConfigureMockMvc
class ApiTest {
    @MockitoBean PublicProgress provider;
    @Autowired MockMvc mvc;
    @Test void trackingSurvivesRefreshAndStaysPrivate() throws Exception {
        String token=register("coach@example.org");
        String other=register("private@example.org");
        String profile="{\"leetcodeUsername\":\"learner\",\"company\":\"Zoho\"}";
        String visit="{\"leetcodeUsername\":\"learner\",\"slug\":\"coin-change\"}";
        var history=new Snapshot("learner",new Stats(1,0,1,0),
            List.of(new Event("coin-change","Coin Change",1700000000000L,true,"old")),
            Map.of("Dynamic Programming",1),"test");
        when(provider.fetch("learner",true)).thenReturn(history);
        mvc.perform(post("/api/leetcode/analyze").header("Authorization",token).contentType("application/json").content(profile))
            .andExpect(status().isOk()).andExpect(jsonPath("$.events[0].key").value("old"));
        var req=post("/api/leetcode/open").header("Authorization",token).contentType("application/json").content(visit);
        var started=mvc.perform(req).andExpect(status().isOk()).andExpect(jsonPath("$.baseline[0]").value("old"))
            .andReturn().getResponse().getContentAsString();
        mvc.perform(req).andExpect(status().isOk()).andExpect(content().json(started));
        var fresh=new Event("coin-change","Coin Change",System.currentTimeMillis(),true,"fresh");
        when(provider.fetch("learner",false,true)).thenReturn(new Snapshot("learner",history.counts(),List.of(fresh),Map.of(),"test"));
        mvc.perform(post("/api/leetcode/sync").header("Authorization",token).contentType("application/json")
            .content("{\"leetcodeUsername\":\"learner\"}")).andExpect(status().isOk())
            .andExpect(jsonPath("$.events[0].key").value("fresh"))
            .andExpect(jsonPath("$.visits['coin-change'].slug").value("coin-change"));
        mvc.perform(get("/api/workspace").header("Authorization",token)).andExpect(status().isOk())
            .andExpect(jsonPath("$.user.company").value("Zoho")).andExpect(jsonPath("$.feed.handle").value("learner"));
        mvc.perform(post("/api/leetcode/open").header("Authorization",other).contentType("application/json").content(visit))
            .andExpect(status().isNotFound());
        mvc.perform(post("/api/leetcode/open").header("Authorization",token).contentType("application/json")
            .content(visit.replace("learner","other"))).andExpect(status().isConflict());
        String changed=profile.replace("learner","changed");
        when(provider.fetch("changed",true)).thenReturn(new Snapshot("changed",new Stats(0,0,0,0),List.of(),Map.of(),"test"));
        mvc.perform(post("/api/leetcode/analyze").header("Authorization",token).contentType("application/json").content(changed))
            .andExpect(status().isOk()).andExpect(jsonPath("$.events").isEmpty()).andExpect(jsonPath("$.visits").isEmpty());
    }
    @Test void parsePublicSubmissions() throws Exception {
        var response=mapper.readTree("""
            {"recentSubmissions":[
                {"titleSlug":"coin-change","timestamp":"1700000000","statusDisplay":"Wrong Answer"},
                {"titleSlug":"coin-change","timestamp":"1700000010","statusDisplay":"Accepted"},
                {"titleSlug":"unknown","timestamp":"1700000000"},
                {"titleSlug":"future","timestamp":"2700000000","statusDisplay":"Accepted"}]}
            """);
        var events=PublicProgress.parseEvents(response,false,1800000000000L);
        assertThat(events).hasSize(2);
        assertThat(events.get(0).ok()).isFalse();
        assertThat(events.get(1).ok()).isTrue();
        assertThat(events.get(1).at()).isEqualTo(1700000010000L);
        assertThat(PublicProgress.parseEvents(response,true,1800000000000L)).hasSize(3);
    }
    @Autowired ObjectMapper mapper;
    String register(String email) throws Exception{
        String request="{\"email\":\""+email+"\",\"fullName\":\"Test Student\",\"password\":\"Example_123\"}";
        var result=mvc.perform(post("/api/users/register").contentType(MediaType.APPLICATION_JSON).content(request))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return "Bearer "+mapper.readTree(result).path("token").asText();
    }
    @Test void accountAndRevision() throws Exception{
        var alice=register("alice@example.org");
        var bob=register("bob@example.org");
        mvc.perform(get("/api/workspace")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/users/login").contentType("application/json")
                .content("{\"email\":\"alice@example.org\",\"password\":\"Example_123\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.token").exists());
        mvc.perform(get("/api/users/profile").header("Authorization",alice))
                .andExpect(status().isOk()).andExpect(jsonPath("$.passwordHash").doesNotExist());
        String entry="{\"title\":\"Traverse\",\"topic\":\"Graphs\",\"difficulty\":\"Medium\",\"solvedOn\":\"2024-02-28\"}";
        var response=mvc.perform(post("/api/problems").header("Authorization",alice).contentType("application/json").content(entry))
                .andExpect(status().isOk()).andExpect(jsonPath("$.nextReview").value("2024-02-29"))
                .andReturn().getResponse().getContentAsString();
        long id=mapper.readTree(response).path("id").asLong();
        mvc.perform(get("/api/workspace").header("Authorization",bob)).andExpect(jsonPath("$.problems").isEmpty());
        mvc.perform(delete("/api/problems/"+id).header("Authorization",bob)).andExpect(status().isNotFound());
        mvc.perform(get("/api/workspace").header("Authorization",alice)).andExpect(jsonPath("$.daily.topic").value("Graphs"));
        mvc.perform(post("/api/revisions/"+id+"/submit").header("Authorization",alice).contentType("application/json")
                .content("{\"outcome\":\"Remembered\",\"confidence\":4,\"seconds\":20,\"hints\":0}"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/workspace").header("Authorization",alice)).andExpect(jsonPath("$.problems[0].stage").value(1));
        mvc.perform(post("/api/users/logout").header("Authorization",alice)).andExpect(status().isOk());
        mvc.perform(get("/api/workspace").header("Authorization",alice)).andExpect(status().isUnauthorized());
    }
    @Test void quizOnce() throws Exception{
        var token=register("quiz@example.org");
        var json=mvc.perform(post("/api/tests/start").header("Authorization",token).contentType("application/json")
                .content("{\"kind\":\"SQL\"}")).andExpect(status().isOk()).andExpect(jsonPath("$.questions[0].answer").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        var url="/api/tests/"+mapper.readTree(json).path("id").asLong()+"/submit";
        var bank = mapper.readTree(getClass().getResourceAsStream("/questions.json")).path("SQL");
        var answers = mapper.createArrayNode();
        for (var q : mapper.readTree(json).path("questions")) {
            for (var original : bank) {
                if (!original.path("prompt").equals(q.path("prompt"))) continue;
                var correct = original.path("options").get(original.path("answer").asInt());
                for(int i=0;i<q.path("options").size();i++)
                    if(correct.equals(q.path("options").get(i))) answers.add(i);
            }
        }
        assertThat(answers.size()).isEqualTo(5);
        var req=post(url).header("Authorization",token).contentType("application/json")
                .content("{\"answers\":"+answers+"}");
        mvc.perform(req).andExpect(status().isOk()).andExpect(jsonPath("$.score").value(5))
                .andExpect(jsonPath("$.feedback[0].followUp").isNotEmpty());
        mvc.perform(req).andExpect(status().isConflict());
    }
    @Test void mixedRoundsRotateAndKeepAnswerKeysPrivate() throws Exception {
        var token=register("mixed@example.org");
        var prompts=new java.util.HashSet<String>();
        for (int n=0;n<2;n++) {
            var response=mvc.perform(post("/api/tests/start").header("Authorization",token)
                    .contentType("application/json").content("{\"kind\":\"Mock\"}"))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.questions.length()").value(5))
                    .andExpect(jsonPath("$.questions[*].answer").isEmpty())
                    .andExpect(jsonPath("$.questions[*].explanation").isEmpty())
                    .andReturn().getResponse().getContentAsByteArray();
            var session=mapper.readTree(response);
            var topics=new java.util.HashSet<String>();
            for (var question : session.path("questions")) {
                assertThat(prompts.add(question.path("prompt").asText())).isTrue();
                topics.add(question.path("topic").asText());
            }
            assertThat(topics).hasSize(5);
            var url="/api/tests/"+session.path("id").asLong()+"/submit";
            mvc.perform(post(url).header("Authorization",token).contentType("application/json")
                    .content("{\"answers\":[4,-1,-1,-1,-1]}")).andExpect(status().isBadRequest());
            mvc.perform(post(url).header("Authorization",token).contentType("application/json")
                    .content("{\"answers\":[-1,-1,-1,-1,-1]}")).andExpect(status().isOk())
                    .andExpect(jsonPath("$.score").value(0)).andExpect(jsonPath("$.total").value(5));
        }
    }
    @Test void recallIntervals(){
        assertThat(StudyRules.nextStage(5,"Remembered",0)).isEqualTo(5);
        assertThat(StudyRules.nextStage(3,"Remembered",1)).isZero();
        assertThat(StudyRules.nextStage(3,"Partial",0)).isEqualTo(2);
    }
    @Test void missingLeetCodeProfile() throws Exception{
        var json=mapper.readTree("{\"data\":{\"matchedUser\":null}}");
        assertThatThrownBy(()->LeetCodeApiService.parse(json)).hasMessageContaining("404");
    }
}
