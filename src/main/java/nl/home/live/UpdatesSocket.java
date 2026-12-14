package nl.home.live;

import io.quarkus.websockets.next.OnTextMessage;
import io.quarkus.websockets.next.WebSocket;

/** Screens connect here to hear about changes; see {@link LiveUpdates}. */
@WebSocket(path = "/ws/updates")
public class UpdatesSocket {

    /** Screens send "ping" now and then to keep the connection alive. */
    @OnTextMessage
    public String onMessage(String message) {
        return "ping".equals(message) ? "pong" : null;
    }
}
