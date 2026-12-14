package nl.home.meals;

import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.notNullValue;

@QuarkusTest
class MealPlannerTest {

    @Test
    void planningANewDishAddsItToTheDishList() {
        int dishId = given().contentType(ContentType.JSON)
                .body(Map.of("date", "2026-03-02", "slot", "DINNER", "dishName", "  Pasta pesto ", "note", "with salad"))
                .post("/api/meal-plan")
                .then().statusCode(201)
                .body("dishName", equalTo("Pasta pesto"))
                .body("note", equalTo("with salad"))
                .extract().path("dishId");

        // Same name in different case reuses the dish instead of adding a second one.
        given().contentType(ContentType.JSON)
                .body(Map.of("date", "2026-03-03", "slot", "DINNER", "dishName", "pasta PESTO"))
                .post("/api/meal-plan")
                .then().statusCode(201)
                .body("dishId", equalTo(dishId));

        given().get("/api/dishes/" + dishId)
                .then().statusCode(200)
                .body("timesPlanned", equalTo(2));
    }

    @Test
    void weekQueryReturnsOnlyThatWeekInOrder() {
        plan("2026-04-08", "DINNER", "Soup");
        plan("2026-04-06", "DINNER", "Curry");
        plan("2026-04-06", "LUNCH", "Sandwiches");
        plan("2026-04-13", "DINNER", "Next week dish");

        given().queryParam("from", "2026-04-06").queryParam("to", "2026-04-12")
                .get("/api/meal-plan")
                .then().statusCode(200)
                .body("dishName", contains("Sandwiches", "Curry", "Soup"));
    }

    @Test
    void invalidRangesAreRejected() {
        given().queryParam("from", "2026-04-12").queryParam("to", "2026-04-06")
                .get("/api/meal-plan")
                .then().statusCode(400)
                .body("message", notNullValue());
        given().queryParam("from", "2026-01-01").queryParam("to", "2026-12-31")
                .get("/api/meal-plan")
                .then().statusCode(400);
    }

    @Test
    void entryNeedsADish() {
        given().contentType(ContentType.JSON)
                .body(Map.of("date", "2026-05-01", "slot", "DINNER"))
                .post("/api/meal-plan")
                .then().statusCode(400)
                .body("message", equalTo("Choose a dish or type its name."));
    }

    @Test
    void entriesCanBeMovedAndRemoved() {
        int id = plan("2026-06-01", "DINNER", "Stew");

        given().contentType(ContentType.JSON)
                .body(Map.of("date", "2026-06-02", "slot", "LUNCH", "dishName", "Stew"))
                .put("/api/meal-plan/" + id)
                .then().statusCode(200)
                .body("date", equalTo("2026-06-02"))
                .body("slot", equalTo("LUNCH"));

        given().delete("/api/meal-plan/" + id).then().statusCode(204);
        given().delete("/api/meal-plan/" + id).then().statusCode(404);
    }

    @Test
    void dishInUseCannotBeDeletedButCanBeEdited() {
        int entryId = plan("2026-07-01", "DINNER", "Lasagne");
        int dishId = given().get("/api/meal-plan?from=2026-07-01&to=2026-07-01").then().extract().path("[0].dishId");

        given().contentType(ContentType.JSON)
                .body(Map.of("name", "Lasagne", "ingredients", new String[] {"pasta sheets", " ", "minced meat"}, "notes", "Oven 180C"))
                .put("/api/dishes/" + dishId)
                .then().statusCode(200)
                .body("ingredients", contains("pasta sheets", "minced meat"));

        given().delete("/api/dishes/" + dishId).then().statusCode(409);
        given().delete("/api/meal-plan/" + entryId).then().statusCode(204);
        given().delete("/api/dishes/" + dishId).then().statusCode(204);
    }

    @Test
    void dishNamesMustBeUnique() {
        given().contentType(ContentType.JSON).body(Map.of("name", "Pancakes"))
                .post("/api/dishes").then().statusCode(201);
        given().contentType(ContentType.JSON).body(Map.of("name", "pancakes"))
                .post("/api/dishes").then().statusCode(409);
        given().get("/api/dishes").then().body("name", hasItem("Pancakes"));
        given().contentType(ContentType.JSON).body(Map.of("name", " "))
                .post("/api/dishes").then().statusCode(400);
    }

    @Test
    void dishListShowsHowOftenEachWasPlanned() {
        plan("2026-08-01", "DINNER", "Tacos");
        plan("2026-08-08", "DINNER", "Tacos");
        given().get("/api/dishes")
                .then().statusCode(200)
                .body("findAll { it.name == 'Tacos' }", hasSize(1))
                .body("find { it.name == 'Tacos' }.timesPlanned", equalTo(2));
    }

    private static int plan(String date, String slot, String dishName) {
        return given().contentType(ContentType.JSON)
                .body(Map.of("date", date, "slot", slot, "dishName", dishName))
                .post("/api/meal-plan")
                .then().statusCode(201)
                .extract().path("id");
    }
}
