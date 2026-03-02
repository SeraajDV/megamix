import { ChevronLeft, CircleAlert, Martini } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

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

const API_BASE = "https://www.thecocktaildb.com/api/json/v1/1";

function getIngredients(cocktail: Cocktail) {
  const items: string[] = [];

  for (let index = 1; index <= 15; index += 1) {
    const ingredient = cocktail[`strIngredient${index}`]?.trim();
    const measure = cocktail[`strMeasure${index}`]?.trim();

    if (!ingredient) {
      continue;
    }

    items.push(measure ? `${measure} ${ingredient}` : ingredient);
  }

  return items;
}

async function getCocktail(id: string) {
  const response = await fetch(
    `${API_BASE}/lookup.php?i=${encodeURIComponent(id)}`,
  );

  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as { drinks: Cocktail[] | null };
  return data.drinks?.[0] ?? null;
}

export default async function DrinkDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const cocktail = await getCocktail(id);

  if (!cocktail) {
    notFound();
  }

  const ingredients = getIngredients(cocktail);

  return (
    <main className="min-h-screen bg-linear-to-b from-background via-secondary/20 to-background">
      <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:py-10">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium transition hover:bg-accent hover:text-accent-foreground">
          <ChevronLeft className="h-4 w-4" />
          Back to search
        </Link>

        <article className="overflow-hidden rounded-3xl border border-border bg-card shadow-md">
          <div className="grid md:grid-cols-2">
            <div className="relative min-h-80 bg-muted">
              <Image
                src={cocktail.strDrinkThumb ?? ""}
                alt={cocktail.strDrink}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
                unoptimized
              />
            </div>

            <div className="space-y-6 p-6">
              <div className="space-y-3">
                <p className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
                  <Martini className="h-3.5 w-3.5" />
                  Cocktail details
                </p>
                <h1 className="text-3xl font-bold tracking-tight">
                  {cocktail.strDrink}
                </h1>
                <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
                  {cocktail.strCategory && (
                    <span className="rounded-full bg-secondary px-3 py-1 text-secondary-foreground">
                      {cocktail.strCategory}
                    </span>
                  )}
                  {cocktail.strAlcoholic && (
                    <span className="rounded-full bg-muted px-3 py-1">
                      {cocktail.strAlcoholic}
                    </span>
                  )}
                  {cocktail.strGlass && (
                    <span className="rounded-full bg-muted px-3 py-1">
                      Served in: {cocktail.strGlass}
                    </span>
                  )}
                </div>
              </div>

              <section className="space-y-3">
                <h2 className="text-lg font-semibold">Ingredients</h2>
                {ingredients.length > 0 ? (
                  <ul className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                    {ingredients.map((item) => (
                      <li
                        key={item}
                        className="rounded-lg border border-border bg-background px-3 py-2">
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No ingredients listed.
                  </p>
                )}
              </section>
            </div>
          </div>

          <div className="border-t border-border bg-background/40 p-6">
            <h2 className="mb-3 text-lg font-semibold">Instructions</h2>
            {cocktail.strInstructions ? (
              <p className="whitespace-pre-line text-sm leading-6 text-muted-foreground">
                {cocktail.strInstructions}
              </p>
            ) : (
              <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                <CircleAlert className="h-4 w-4" />
                No instructions available.
              </p>
            )}
          </div>
        </article>
      </div>
    </main>
  );
}
