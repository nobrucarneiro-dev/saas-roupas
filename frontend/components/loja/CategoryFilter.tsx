'use client';

interface CategoryFilterProps {
  onCategoryChange?: (categoryId: string) => void;
  activeCategory?: string;
  productCategories?: string[];
}

const fashionCategories = [
  { id: 'all', name: 'Todos' },
  { id: 'camisetas', name: 'Camisetas' },
  { id: 'calcas', name: 'Calças' },
  { id: 'vestidos', name: 'Vestidos' },
  { id: 'casacos', name: 'Casacos' },
  { id: 'outros', name: 'Outros' },
];

export default function CategoryFilter({ onCategoryChange, activeCategory = 'all', productCategories = [] }: CategoryFilterProps) {
  const categories = productCategories.length > 0
    ? [{ id: 'all', name: 'Todos' }, ...productCategories.map((name) => ({ id: `category:${name}`, name }))]
    : fashionCategories;
  return (
    <nav className="border-b border-black/5 bg-white" aria-label="Categorias de produtos">
      <div className="mx-auto max-w-7xl overflow-x-auto px-4 sm:px-6 lg:px-8 scrollbar-hide">
        <div className="flex min-w-max items-center justify-center gap-7 sm:gap-9">
          {categories.map((category) => {
            const ativo = activeCategory === category.id;
            return (
              <button
                type="button"
                key={category.id}
                onClick={() => onCategoryChange?.(category.id)}
                aria-pressed={ativo}
                className={`relative py-4 text-sm font-semibold transition ${ativo ? 'text-[#171717]' : 'text-[#737773] hover:text-[#171717]'}`}
              >
                {category.name}
                <span className={`absolute inset-x-0 bottom-0 h-0.5 origin-center bg-[#7fa98a] transition-transform ${ativo ? 'scale-x-100' : 'scale-x-0'}`} />
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
