import { DraftList } from "@/features/editor/DraftList";
import { TemplateGallery } from "@/features/templates/TemplateGallery";

export default function AppPage() {
  return (
    <div className="space-y-8">
      <DraftList />
      <TemplateGallery />
    </div>
  );
}
