package nl.home.meals;

import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;
import nl.home.live.LiveUpdates;
import nl.home.meals.Dtos.DishInput;
import nl.home.meals.Dtos.DishView;

import java.util.List;
import java.util.Map;

@Path("/dishes")
public class DishResource {

    @Inject
    LiveUpdates live;

    @GET
    public List<DishView> list() {
        Map<Long, Long> counts = MealPlanEntry.countsPerDish();
        return Dish.listAlphabetical().stream()
                .map(d -> DishView.of(d, counts.getOrDefault(d.id, 0L)))
                .toList();
    }

    @GET
    @Path("/{id}")
    public DishView get(Long id) {
        Dish d = find(id);
        return DishView.of(d, MealPlanEntry.countForDish(d));
    }

    @POST
    @Transactional
    public Response create(@Valid DishInput input) {
        ensureNameFree(input.name(), null);
        Dish d = new Dish();
        apply(d, input);
        d.persist();
        live.changed(LiveUpdates.DISHES);
        return Response.status(Response.Status.CREATED).entity(DishView.of(d, 0)).build();
    }

    @PUT
    @Path("/{id}")
    @Transactional
    public DishView update(Long id, @Valid DishInput input) {
        Dish d = find(id);
        ensureNameFree(input.name(), id);
        apply(d, input);
        // A renamed dish shows up in the week plan too.
        live.changed(LiveUpdates.DISHES, LiveUpdates.MEAL_PLAN);
        return DishView.of(d, MealPlanEntry.countForDish(d));
    }

    @DELETE
    @Path("/{id}")
    @Transactional
    public void delete(Long id) {
        Dish d = find(id);
        if (MealPlanEntry.countForDish(d) > 0) {
            throw conflict("This dish is still in the meal plan. Take it out of the plan first.");
        }
        d.delete();
        live.changed(LiveUpdates.DISHES);
    }

    private static Dish find(Long id) {
        Dish d = Dish.findById(id);
        if (d == null) {
            throw new NotFoundException();
        }
        return d;
    }

    private static void ensureNameFree(String name, Long ownId) {
        Dish.findByName(name)
                .filter(existing -> !existing.id.equals(ownId))
                .ifPresent(existing -> {
                    throw conflict("There is already a dish called \"" + existing.name + "\".");
                });
    }

    private static WebApplicationException conflict(String message) {
        return new WebApplicationException(
                Response.status(Response.Status.CONFLICT).entity(new ErrorBody(message)).build());
    }

    private static void apply(Dish d, DishInput input) {
        d.name = input.name().strip();
        d.ingredients = Dtos.joinLines(input.ingredients());
        d.notes = Dtos.clean(input.notes());
    }
}
