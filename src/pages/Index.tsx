import DuplicateModifier from "@/components/DuplicateModifier";
import { Fingerprint } from "lucide-react";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10 border border-primary/20">
            <Fingerprint className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-foreground">UniqueID</h1>
            <p className="text-xs text-muted-foreground">Duplicate Entry Modifier</p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 md:py-12">
        {/* Hero Section */}
        <section className="text-center mb-10">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Make Every Entry{" "}
            <span className="text-primary glow-text">Unique</span>
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-base md:text-lg">
            Paste your list of entries and instantly transform duplicates into
            unique values. Perfect for handling 400+ entries with smart suffix
            generation.
          </p>
        </section>

        {/* Tool Component */}
        <DuplicateModifier />

        {/* Features Section */}
        <section className="mt-16 grid sm:grid-cols-3 gap-6 max-w-4xl mx-auto">
          <FeatureCard
            title="Smart Detection"
            description="Automatically identifies duplicate entries regardless of case"
          />
          <FeatureCard
            title="Unique Suffixes"
            description="Appends numbers and letters to make each entry distinct"
          />
          <FeatureCard
            title="Bulk Processing"
            description="Handles hundreds of entries in milliseconds"
          />
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/50 mt-auto">
        <div className="container mx-auto px-4 py-6 text-center text-sm text-muted-foreground">
          Built for efficiency. Paste, process, done.
        </div>
      </footer>
    </div>
  );
};

const FeatureCard = ({
  title,
  description,
}: {
  title: string;
  description: string;
}) => (
  <div className="p-5 rounded-lg bg-card border border-border/50 hover:border-primary/30 transition-colors">
    <h3 className="font-semibold text-foreground mb-2">{title}</h3>
    <p className="text-sm text-muted-foreground">{description}</p>
  </div>
);

export default Index;
