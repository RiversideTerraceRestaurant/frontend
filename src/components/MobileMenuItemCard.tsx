import { Card, CardContent } from "@/components/ui/card";
import { Image as ImageIcon } from "lucide-react";
import { MenuItem } from "@/type/type";
import { useLanguage, Language } from "@/contexts/LanguageContext";
import { MenuBadges } from "@/components/MenuBadges";

interface MobileMenuItemCardProps {
  item: MenuItem;
  onClick: () => void;
}

const descriptionKeyMap: Record<Language, keyof MenuItem> = {
  en: "description",
  ko: "description_ko",
  ja: "description_ja",
  cn: "description_cn",
  vi: "description_vi",
  ru: "description_ru",
  kz: "description_kz",
  es: "description_es",
  fr: "description_fr",
  it: "description_it",
  th: "description_th",
  ms: "description_ms",
  id: "description_id",
};

export const MobileMenuItemCard = ({ item, onClick }: MobileMenuItemCardProps) => {
  const { language } = useLanguage();
  
  const descriptionKey = descriptionKeyMap[language];
  const description = (item[descriptionKey] as string) || item.description || "";

  return (
    <Card
      className="overflow-hidden cursor-pointer active:scale-95 transition-transform duration-200 border border-border/50 "
      onClick={onClick}
    >
      <div className="relative aspect-square bg-muted">
        {item.image_url ? (
          <img
            src={item.thumbnail_url || item.image_url}
            alt={item.name}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-muted to-muted/50">
            <ImageIcon className="w-8 h-8 text-muted-foreground" />
          </div>
        )}
        <MenuBadges badges={item.badges} showLabel={false} className="absolute top-1.5 left-1.5" />
      </div>
      <CardContent className="p-3">
        <h3 className="font-sans font-semibold text-sm text-foreground truncate">{item.name}</h3>
        <div className="flex items-center gap-1 flex-wrap">
          <span className="text-primary font-bold text-sm">
            {item.price.toLocaleString('vi-VN')} ₫
          </span>
          {item.vat > 0 && (
            <span className="text-[10px] text-muted-foreground">
              (+{item.vat}% VAT)
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
          {description}
        </p>
      </CardContent>
    </Card>
  );
};
