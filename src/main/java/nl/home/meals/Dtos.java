package nl.home.meals;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

/** Request and response shapes for the meal planner API. */
public final class Dtos {

    private Dtos() {
    }

    public record DishView(Long id, String name, List<String> ingredients, String notes, long timesPlanned) {
        static DishView of(Dish d, long timesPlanned) {
            return new DishView(d.id, d.name, lines(d.ingredients), d.notes, timesPlanned);
        }
    }

    public record DishInput(
            @NotBlank @Size(max = 200) String name,
            List<String> ingredients,
            String notes) {
    }

    public record EntryView(Long id, LocalDate date, MealSlot slot, Long dishId, String dishName, String note) {
        static EntryView of(MealPlanEntry e) {
            return new EntryView(e.id, e.date, e.slot, e.dish.id, e.dish.name, e.note);
        }
    }

    /** Give either dishId or dishName; a dishName we have never seen creates a new dish. */
    public record EntryInput(
            @NotNull LocalDate date,
            @NotNull MealSlot slot,
            Long dishId,
            @Size(max = 200) String dishName,
            String note) {
    }

    static List<String> lines(String text) {
        return text.lines().map(String::strip).filter(s -> !s.isEmpty()).toList();
    }

    static String joinLines(List<String> lines) {
        if (lines == null) {
            return "";
        }
        return String.join("\n", lines.stream().map(String::strip).filter(s -> !s.isEmpty()).toList());
    }

    static String clean(String text) {
        return text == null ? "" : text.strip();
    }
}
