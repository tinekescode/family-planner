package nl.home.meals;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;

import java.util.List;
import java.util.Locale;
import java.util.Optional;

/** Something we eat. The list builds itself up as meals get planned. */
@Entity
public class Dish extends PanacheEntityBase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(nullable = false)
    public String name;

    /** One ingredient per line. Will feed the grocery list later. */
    /** Lowercased name, kept unique so the same dish isn't added twice. */
    @Column(name = "name_key", nullable = false, unique = true)
    String nameKey;

    @Column(nullable = false)
    public String ingredients = "";

    @Column(nullable = false)
    public String notes = "";

    @PrePersist
    @PreUpdate
    void updateNameKey() {
        nameKey = key(name);
    }

    static String key(String name) {
        return name.strip().toLowerCase(Locale.ROOT);
    }

    public static Optional<Dish> findByName(String name) {
        return find("nameKey", key(name)).firstResultOptional();
    }

    public static List<Dish> listAlphabetical() {
        return list("order by lower(name)");
    }
}
