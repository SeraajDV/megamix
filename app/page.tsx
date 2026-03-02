"use client";

import { cn } from "@/lib/utils";
import { Heart, Martini, Search, Shuffle, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";

const API_BASE = "https://www.thecocktaildb.com/api/json/v1/1";
const FAVORITES_KEY = "megamix:favorites:v1";

type Cocktail = {
  idDrink: string;
  strDrink: string;
  strCategory: string | null;
  strAlcoholic: string | null;
  strGlass: string | null;
  strInstructions: string | null;
  strDrinkThumb: string | null;
  [key: string]: string | null;
};

function formatIngredients(cocktail: Cocktail) {
  const ingredients: string[] = [];

  for (let index = 1; index <= 15; index += 1) {
    const ingredient = cocktail[`strIngredient${index}`]?.trim();
    const measure = cocktail[`strMeasure${index}`]?.trim();

    if (!ingredient) {
      continue;
    }

    ingredients.push(measure ? `${measure} ${ingredient}` : ingredient);
  }

  return ingredients.slice(0, 4).join(" · ");
}

function CocktailCard({
  cocktail,
  isFavorite,
  onToggleFavorite,
}: {
  cocktail: Cocktail;
  isFavorite: boolean;
  onToggleFavorite: (cocktail: Cocktail) => void;
}) {
  return (
    <article className="group overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <Link
        href={`/drink/${cocktail.idDrink}`}
        className="block">
        <div className="relative aspect-4/3 overflow-hidden bg-muted">
          <Image
            src={cocktail.strDrinkThumb ?? ""}
            alt={cocktail.strDrink}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover transition duration-300 group-hover:scale-105"
            unoptimized
          />
        </div>
      </Link>

      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <Link
            href={`/drink/${cocktail.idDrink}`}
            className="line-clamp-1 text-lg font-semibold transition hover:text-primary">
            {cocktail.strDrink}
          </Link>
          <button
            type="button"
            onClick={() => onToggleFavorite(cocktail)}
            className={cn(
              "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition",
              isFavorite
                ? "border-primary/40 bg-primary/15 text-primary"
                : "border-border bg-background text-muted-foreground hover:bg-accent hover:text-accent-foreground",
            )}
            aria-label={
              isFavorite ? "Remove from favorites" : "Add to favorites"
            }>
            <Heart className={cn("h-4 w-4", isFavorite && "fill-primary")} />
          </button>
        </div>

        <div className="flex flex-wrap gap-2 text-xs font-medium text-muted-foreground">
          {cocktail.strCategory && (
            <span className="rounded-full bg-secondary px-2.5 py-1 text-secondary-foreground">
              {cocktail.strCategory}
            </span>
          )}
          {cocktail.strAlcoholic && (
            <span className="rounded-full bg-muted px-2.5 py-1">
              {cocktail.strAlcoholic}
            </span>
          )}
        </div>

        <p className="line-clamp-2 text-sm text-muted-foreground">
          {formatIngredients(cocktail) || "No ingredients listed"}
        </p>

        <Link
          href={`/drink/${cocktail.idDrink}`}
          className="inline-block text-sm font-medium text-primary transition hover:opacity-80">
          View details →
        </Link>
      </div>
    </article>
  );
}

export default function Home() {
  const [query, setQuery] = useState("margarita");
  const [activeQuery, setActiveQuery] = useState("margarita");
  const [results, setResults] = useState<Cocktail[]>([]);
  const [favorites, setFavorites] = useState<Record<string, Cocktail>>({});
  const [randomCocktail, setRandomCocktail] = useState<Cocktail | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isRandomLoading, setIsRandomLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const favoriteList = useMemo(() => Object.values(favorites), [favorites]);

  const searchCocktails = async (term: string) => {
    setIsSearching(true);
    setError(null);

    try {
      const response = await fetch(
        `${API_BASE}/search.php?s=${encodeURIComponent(term.trim())}`,
      );

      if (!response.ok) {
        throw new Error("Search request failed.");
      }

      const data = (await response.json()) as { drinks: Cocktail[] | null };
      setResults(data.drinks ?? []);
      setActiveQuery(term);
    } catch {
      setError("Could not load cocktails right now.");
    } finally {
      setIsSearching(false);
    }
  };

  const loadRandomCocktail = async () => {
    setIsRandomLoading(true);

    try {
      const response = await fetch(`${API_BASE}/random.php`);

      if (!response.ok) {
        throw new Error("Random request failed.");
      }

      const data = (await response.json()) as { drinks: Cocktail[] | null };
      setRandomCocktail(data.drinks?.[0] ?? null);
    } catch {
      setError("Could not load a random cocktail right now.");
    } finally {
      setIsRandomLoading(false);
    }
  };

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(FAVORITES_KEY);

      if (stored) {
        const parsed = JSON.parse(stored) as Cocktail[];
        const normalized = parsed.reduce<Record<string, Cocktail>>(
          (acc, cocktail) => {
            acc[cocktail.idDrink] = cocktail;
            return acc;
          },
          {},
        );
        setFavorites(normalized);
      }
    } catch {
      setFavorites({});
    }

    void Promise.all([searchCocktails("margarita"), loadRandomCocktail()]);
  }, []);

  const persistFavorites = (nextFavorites: Record<string, Cocktail>) => {
    setFavorites(nextFavorites);
    window.localStorage.setItem(
      FAVORITES_KEY,
      JSON.stringify(Object.values(nextFavorites)),
    );
  };

  const toggleFavorite = (cocktail: Cocktail) => {
    const nextFavorites = { ...favorites };

    if (nextFavorites[cocktail.idDrink]) {
      delete nextFavorites[cocktail.idDrink];
    } else {
      nextFavorites[cocktail.idDrink] = cocktail;
    }

    persistFavorites(nextFavorites);
  };

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!query.trim()) {
      return;
    }
    void searchCocktails(query);
  };

  return (
    <main className="min-h-screen bg-linear-to-b from-background via-secondary/25 to-background">
      <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:py-10">
        <header className="overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-md">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
                <Sparkles className="h-4 w-4" />
                Cocktail finder
              </p>
              <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
                MegaMix
              </h1>
              <p className="mt-2 max-w-2xl text-muted-foreground">
                Discover delicious cocktail recipes, then save your favorites
                for later.
              </p>
            </div>

            <form
              onSubmit={handleSearch}
              className="w-full max-w-xl">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search cocktails by name"
                    className="h-11 w-full rounded-xl border border-input bg-background pl-10 pr-3 text-sm shadow-xs outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/30"
                  />
                </div>
                <button
                  type="submit"
                  className="h-11 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-70"
                  disabled={isSearching}>
                  {isSearching ? "Searching..." : "Search"}
                </button>
                <button
                  type="button"
                  onClick={() => void loadRandomCocktail()}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-semibold transition hover:bg-accent hover:text-accent-foreground disabled:opacity-70"
                  disabled={isRandomLoading}>
                  <Shuffle className="h-4 w-4" />
                  Random
                </button>
              </div>
            </form>
          </div>
        </header>

        {randomCocktail && (
          <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-md">
            <div className="grid gap-0 md:grid-cols-2">
              <Link
                href={`/drink/${randomCocktail.idDrink}`}
                className="relative min-h-64 bg-muted">
                <Image
                  src={randomCocktail.strDrinkThumb ?? ""}
                  alt={randomCocktail.strDrink}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                  unoptimized
                />
              </Link>
              <div className="space-y-4 p-6">
                <p className="inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-xs font-semibold uppercase tracking-wide text-secondary-foreground">
                  <Martini className="h-3.5 w-3.5" />
                  Spotlight
                </p>
                <Link
                  href={`/drink/${randomCocktail.idDrink}`}
                  className="block text-2xl font-bold transition hover:text-primary">
                  {randomCocktail.strDrink}
                </Link>
                <p className="text-sm text-muted-foreground">
                  {formatIngredients(randomCocktail) || "No ingredients listed"}
                </p>
                {randomCocktail.strInstructions && (
                  <p className="line-clamp-4 text-sm text-muted-foreground">
                    {randomCocktail.strInstructions}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => toggleFavorite(randomCocktail)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition",
                    favorites[randomCocktail.idDrink]
                      ? "border-primary/40 bg-primary/10 text-primary"
                      : "border-border bg-background hover:bg-accent hover:text-accent-foreground",
                  )}>
                  <Heart
                    className={cn(
                      "h-4 w-4",
                      favorites[randomCocktail.idDrink] && "fill-primary",
                    )}
                  />
                  {favorites[randomCocktail.idDrink]
                    ? "Saved to favorites"
                    : "Save to favorites"}
                </button>
                <div>
                  <Link
                    href={`/drink/${randomCocktail.idDrink}`}
                    className="inline-block text-sm font-medium text-primary transition hover:opacity-80">
                    Open full recipe →
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">
              Results for “{activeQuery}”
            </h2>
            <span className="rounded-full bg-muted px-3 py-1 text-sm text-muted-foreground">
              {results.length} found
            </span>
          </div>

          {error && (
            <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive-foreground">
              {error}
            </div>
          )}

          {!isSearching && results.length === 0 && !error ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-muted-foreground">
              No cocktails found. Try a different search.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((cocktail) => (
                <CocktailCard
                  key={cocktail.idDrink}
                  cocktail={cocktail}
                  isFavorite={Boolean(favorites[cocktail.idDrink])}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Your favorites</h2>
            <span className="rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
              {favoriteList.length}
            </span>
          </div>

          {favoriteList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-muted-foreground">
              Save cocktails you love and they’ll stay here in your browser.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {favoriteList.map((cocktail) => (
                <CocktailCard
                  key={cocktail.idDrink}
                  cocktail={cocktail}
                  isFavorite
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
