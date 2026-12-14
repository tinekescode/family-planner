package nl.home.meals;

import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;
import nl.home.live.LiveUpdates;
import nl.home.meals.Dtos.EntryInput;
import nl.home.meals.Dtos.EntryView;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Path("/meal-plan")
public class MealPlanResource {

    static final long MAX_RANGE_DAYS = 62;

    @Inject
    LiveUpdates live;

    /** Entries from {@code from} up to and including {@code to}. */
    @GET
    public List<EntryView> list(@QueryParam("from") LocalDate from, @QueryParam("to") LocalDate to) {
        if (from == null || to == null || to.isBefore(from)) {
            throw badRequest("Give a valid 'from' and 'to' date (yyyy-mm-dd).");
        }
        if (ChronoUnit.DAYS.between(from, to) > MAX_RANGE_DAYS) {
            throw badRequest("Ask for at most " + MAX_RANGE_DAYS + " days at a time.");
        }
        return MealPlanEntry.between(from, to).stream().map(EntryView::of).toList();
    }

    @POST
    @Transactional
    public Response create(@Valid EntryInput input) {
        MealPlanEntry e = new MealPlanEntry();
        apply(e, input);
        e.persist();
        live.changed(LiveUpdates.MEAL_PLAN, LiveUpdates.DISHES);
        return Response.status(Response.Status.CREATED).entity(EntryView.of(e)).build();
    }

    @PUT
    @Path("/{id}")
    @Transactional
    public EntryView update(Long id, @Valid EntryInput input) {
        MealPlanEntry e = find(id);
        apply(e, input);
        live.changed(LiveUpdates.MEAL_PLAN, LiveUpdates.DISHES);
        return EntryView.of(e);
    }

    @DELETE
    @Path("/{id}")
    @Transactional
    public void delete(Long id) {
        find(id).delete();
        live.changed(LiveUpdates.MEAL_PLAN, LiveUpdates.DISHES);
    }

    private static MealPlanEntry find(Long id) {
        MealPlanEntry e = MealPlanEntry.findById(id);
        if (e == null) {
            throw new NotFoundException();
        }
        return e;
    }

    private static void apply(MealPlanEntry e, EntryInput input) {
        e.date = input.date();
        e.slot = input.slot();
        e.dish = resolveDish(input);
        e.note = Dtos.clean(input.note());
    }

    /** Use the given dish id, or find the dish by name, adding it if we have never had it before. */
    private static Dish resolveDish(EntryInput input) {
        if (input.dishId() != null) {
            Dish d = Dish.findById(input.dishId());
            if (d == null) {
                throw badRequest("That dish no longer exists.");
            }
            return d;
        }
        if (input.dishName() == null || input.dishName().isBlank()) {
            throw badRequest("Choose a dish or type its name.");
        }
        return Dish.findByName(input.dishName()).orElseGet(() -> {
            Dish d = new Dish();
            d.name = input.dishName().strip();
            d.persist();
            return d;
        });
    }

    private static WebApplicationException badRequest(String message) {
        return new BadRequestException(
                Response.status(Response.Status.BAD_REQUEST).entity(new ErrorBody(message)).build());
    }
}
