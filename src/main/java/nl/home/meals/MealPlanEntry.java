package nl.home.meals;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** A dish planned for a meal on a given day. */
@Entity
@Table(name = "meal_plan_entry")
public class MealPlanEntry extends PanacheEntityBase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(name = "plan_date", nullable = false)
    public LocalDate date;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    public MealSlot slot;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "dish_id")
    public Dish dish;

    @Column(nullable = false)
    public String note = "";

    public static List<MealPlanEntry> between(LocalDate from, LocalDate to) {
        // Sort in Java: the slot is stored as text, and LUNCH must come before DINNER.
        return MealPlanEntry.<MealPlanEntry>list("date >= ?1 and date <= ?2", from, to).stream()
                .sorted(Comparator.comparing((MealPlanEntry e) -> e.date)
                        .thenComparing(e -> e.slot)
                        .thenComparing(e -> e.id))
                .toList();
    }

    public static long countForDish(Dish dish) {
        return count("dish", dish);
    }

    /** How often each dish has been planned, keyed by dish id. */
    public static Map<Long, Long> countsPerDish() {
        return getEntityManager()
                .createQuery("select e.dish.id, count(e) from MealPlanEntry e group by e.dish.id", Object[].class)
                .getResultStream()
                .collect(Collectors.toMap(r -> (Long) r[0], r -> (Long) r[1]));
    }
}
