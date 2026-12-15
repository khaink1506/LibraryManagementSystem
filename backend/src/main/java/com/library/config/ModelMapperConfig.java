package com.library.config;

import com.library.dto.response.book.BookResponse;
import com.library.dto.response.book.BookSummaryResponse;
import com.library.dto.response.book.GenreResponse;
import com.library.dto.response.membership.PlanResponse;
import com.library.dto.response.membership.SubscriptionResponse;
import com.library.dto.response.user.UserResponse;
import com.library.entity.Book;
import com.library.entity.Genre;
import com.library.entity.Subscription;
import com.library.entity.SubscriptionPlan;
import com.library.entity.User;
import com.library.util.Avatars;
import com.library.util.PlanPricing;
import org.modelmapper.ModelMapper;
import org.modelmapper.convention.MatchingStrategies;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Entity -> response DTO mappings. Same-named properties map by themselves; computed fields are filled by a
 * post-converter, and fields that come from other tables are skipped (the service sets them).
 *
 * Only entity -> DTO: entities keep their rules in constructors and methods (normalized ISBN, hashed password, stock
 * counters), so request DTOs are applied through those, never copied onto entities field by field.
 */
@Configuration
public class ModelMapperConfig {

	private static final int BLURB_LENGTH = 220;

	@Bean
	public ModelMapper modelMapper() {
		ModelMapper mapper = new ModelMapper();
		// STRICT: no guessing between similar names (e.g. never Subscription.planId -> SubscriptionResponse.plan.id)
		mapper.getConfiguration()
			.setMatchingStrategy(MatchingStrategies.STRICT)
			// a null source property never overwrites a value already on the destination
			.setSkipNullEnabled(true);

		mapper.createTypeMap(Genre.class, GenreResponse.class);

		mapper.createTypeMap(Book.class, BookSummaryResponse.class)
			.setPostConverter(ctx -> {
				ctx.getDestination().setBlurb(blurb(ctx.getSource().getDescription()));
				return ctx.getDestination();
			});

		// genres and waitingCount come from other tables: BookService sets them
		mapper.createTypeMap(Book.class, BookResponse.class)
			.addMappings(m -> {
				m.skip(BookResponse::setGenres);
				m.skip(BookResponse::setWaitingCount);
			});

		// passwordHash and googleSub are never exposed: only whether a password exists
		mapper.createTypeMap(User.class, UserResponse.class)
			.setPostConverter(ctx -> {
				User user = ctx.getSource();
				ctx.getDestination().setAvatarUrl(Avatars.url(user.getAvatarFile()));
				ctx.getDestination().setHasPassword(user.getPasswordHash() != null);
				return ctx.getDestination();
			});

		mapper.createTypeMap(SubscriptionPlan.class, PlanResponse.class)
			.addMappings(m -> m.skip(PlanResponse::setYearlyPriceMinor))
			.setPostConverter(ctx -> {
				SubscriptionPlan plan = ctx.getSource();
				ctx.getDestination().setYearlyPriceMinor(PlanPricing.yearlyPrice(plan));
				ctx.getDestination().setYearlyPriceAuto(plan.getYearlyPriceMinor() == null);
				return ctx.getDestination();
			});

		// the plan is a separate entity: MembershipService maps it and sets it
		mapper.createTypeMap(Subscription.class, SubscriptionResponse.class)
			.addMappings(m -> m.skip(SubscriptionResponse::setPlan));

		return mapper;
	}

	// start of the description for list views, cut at a word boundary
	static String blurb(String description) {
		if (description == null || description.isBlank()) {
			return null;
		}
		String text = description.strip().replaceAll("\\s+", " ");
		if (text.length() <= BLURB_LENGTH) {
			return text;
		}
		int cut = text.lastIndexOf(' ', BLURB_LENGTH);
		return text.substring(0, cut > 0 ? cut : BLURB_LENGTH) + "…";
	}

}
