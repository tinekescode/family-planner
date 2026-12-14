package nl.home.live;

import io.quarkus.logging.Log;
import io.quarkus.websockets.next.OpenConnections;
import io.vertx.core.json.JsonObject;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Event;
import jakarta.enterprise.event.Observes;
import jakarta.enterprise.event.TransactionPhase;
import jakarta.inject.Inject;

import java.util.List;

/**
 * Tells every open screen (phones, the kitchen iPad) what changed, so they can reload it.
 * The message goes out only after the database transaction commits, so screens never fetch stale data.
 */
@ApplicationScoped
public class LiveUpdates {

    public static final String MEAL_PLAN = "meal-plan";
    public static final String DISHES = "dishes";

    record Changed(List<String> topics) {
    }

    @Inject
    Event<Changed> events;

    @Inject
    OpenConnections connections;

    public void changed(String... topics) {
        events.fire(new Changed(List.of(topics)));
    }

    void broadcast(@Observes(during = TransactionPhase.AFTER_SUCCESS) Changed changed) {
        String message = new JsonObject().put("changed", changed.topics()).encode();
        connections.forEach(c -> c.sendText(message).subscribe().with(
                ok -> { },
                err -> Log.debugf("Could not notify a screen: %s", err.getMessage())));
    }
}
