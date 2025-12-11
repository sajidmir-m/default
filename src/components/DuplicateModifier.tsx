import { useState, useCallback } from "react";
import { Copy, Check, Zap, RotateCcw, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";

interface Stats {
  total: number;
  unique: number;
  duplicates: number;
  modified: number;
}

const DuplicateModifier = () => {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [stats, setStats] = useState<Stats | null>(null);
  const [copied, setCopied] = useState(false);
  const [processing, setProcessing] = useState(false);

  const sanitizeEntry = (entry: string) => entry.replace(/\s+/g, "");

  const normalizeGmail = (value: string) => {
    const parts = value.split("@");
    if (parts.length !== 2) return value;
    const [local, domainRaw] = parts;
    if (!local) return value;
    const domain = domainRaw.toLowerCase();
    if (domain.startsWith("gmail.")) {
      return `${local}@gmail.com`;
    }
    // If the domain is close to gmail (typo like gmaill, gmal, etc.), force gmail.com
    if (/^gma?i?l/.test(domain)) {
      return `${local}@gmail.com`;
    }
    return value;
  };

  const isEmail = (value: string) => {
    const parts = value.split("@");
    return parts.length === 2 && parts[0].length > 0 && parts[1].includes(".");
  };

  const modifyEmail = (entry: string, index: number, existingEntries: Set<string>): string => {
    const [local, domain] = entry.split("@");
    let attempt = index;
    const maxAttempts = 10000;

    while (attempt < maxAttempts) {
      const candidate = `${local}+${attempt}@${domain}`;
      if (!existingEntries.has(candidate.toLowerCase())) {
        return candidate;
      }
      attempt++;
    }

    // Final fallback to preserve domain
    return `${local}${index}@${domain}`;
  };

  const modifyEntry = (entry: string, index: number, existingEntries: Set<string>): string => {
    if (isEmail(entry)) {
      return modifyEmail(entry, index, existingEntries);
    }
    const chars = entry.split("");
    
    // Find all digit and letter positions from the end
    const modifiablePositions: number[] = [];
    for (let i = chars.length - 1; i >= 0; i--) {
      if (/[0-9a-zA-Z]/.test(chars[i])) {
        modifiablePositions.push(i);
      }
    }
    
    if (modifiablePositions.length === 0) {
      // No modifiable characters, return with number appended
      let result = `${entry}${index}`;
      while (existingEntries.has(result.toLowerCase())) {
        result = `${entry}${index + Math.random().toString(36).slice(2, 4)}`;
      }
      return result;
    }
    
    // Try to create a unique entry by modifying positions
    let attempt = index;
    const maxAttempts = 10000;
    
    while (attempt < maxAttempts) {
      const newChars = [...chars];
      let remaining = attempt;
      
      // Distribute the modification across multiple positions
      for (const pos of modifiablePositions) {
        const char = chars[pos];
        
        if (/[0-9]/.test(char)) {
          const digit = parseInt(char, 10);
          const change = remaining % 10;
          remaining = Math.floor(remaining / 10);
          newChars[pos] = ((digit + change) % 10).toString();
        } else if (/[a-z]/.test(char)) {
          const code = char.charCodeAt(0) - 97;
          const change = remaining % 26;
          remaining = Math.floor(remaining / 26);
          newChars[pos] = String.fromCharCode(97 + ((code + change) % 26));
        } else if (/[A-Z]/.test(char)) {
          const code = char.charCodeAt(0) - 65;
          const change = remaining % 26;
          remaining = Math.floor(remaining / 26);
          newChars[pos] = String.fromCharCode(65 + ((code + change) % 26));
        }
        
        if (remaining === 0) break;
      }
      
      const result = newChars.join("");
      if (!existingEntries.has(result.toLowerCase())) {
        return result;
      }
      
      attempt++;
    }
    
    // Fallback: return with slight modification
    return chars.join("") + index.toString();
  };

  const processEntries = useCallback(() => {
    if (!input.trim()) {
      toast({
        title: "No input",
        description: "Please paste your entries first",
        variant: "destructive",
      });
      return;
    }

    setProcessing(true);

    // Small delay for visual feedback
    setTimeout(() => {
      const lines = input
        .split("\n")
        .map((line) => normalizeGmail(sanitizeEntry(line.trim())))
        .filter((line) => line !== "");
      const countMap = new Map<string, number>();
      const resultMap = new Map<string, number>();
      const results: string[] = [];

      // First pass: count occurrences
      lines.forEach((line) => {
        const normalized = line.toLowerCase();
        countMap.set(normalized, (countMap.get(normalized) || 0) + 1);
      });

      // Track all entries for uniqueness checking
      const allEntries = new Set<string>();

      // Second pass: modify duplicates
      let modifiedCount = 0;
      lines.forEach((line) => {
        const entry = line;
        const key = entry.toLowerCase();
        const totalCount = countMap.get(key) || 1;

        if (totalCount > 1) {
          const currentIndex = resultMap.get(key) || 0;
          resultMap.set(key, currentIndex + 1);

          if (currentIndex === 0) {
            // First occurrence stays as is
            results.push(entry);
            allEntries.add(entry.toLowerCase());
          } else {
            // Modify subsequent occurrences by changing digits/letters within the entry
            const modified = modifyEntry(entry, currentIndex, allEntries);
            results.push(modified);
            allEntries.add(modified.toLowerCase());
            modifiedCount++;
          }
        } else {
          results.push(entry);
          allEntries.add(entry.toLowerCase());
        }
      });

      const uniqueOriginal = countMap.size;
      const duplicateEntries = lines.length - uniqueOriginal;

      setOutput(results.join("\n"));
      setStats({
        total: lines.length,
        unique: uniqueOriginal,
        duplicates: duplicateEntries,
        modified: modifiedCount,
      });
      setProcessing(false);

      toast({
        title: "Processing complete",
        description: `Modified ${modifiedCount} duplicate entries`,
      });
    }, 300);
  }, [input]);


  const copyToClipboard = async () => {
    if (!output) return;
    
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      toast({
        title: "Copied!",
        description: "Results copied to clipboard",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({
        title: "Failed to copy",
        description: "Please select and copy manually",
        variant: "destructive",
      });
    }
  };

  const reset = () => {
    setInput("");
    setOutput("");
    setStats(null);
    setCopied(false);
  };

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6 animate-slide-up">
      {/* Stats Bar */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="Total Entries" value={stats.total} />
          <StatCard label="Unique Values" value={stats.unique} color="success" />
          <StatCard label="Duplicates Found" value={stats.duplicates} color="warning" />
          <StatCard label="Modified" value={stats.modified} color="primary" />
        </div>
      )}

      {/* Main Content */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Input Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-muted-foreground">
              Input Entries
            </label>
            <span className="text-xs text-muted-foreground font-mono">
              {input.split("\n").filter((l) => l.trim()).length} lines
            </span>
          </div>
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste your entries here (one per line)...&#10;&#10;Example:&#10;john@email.com&#10;jane@email.com&#10;john@email.com&#10;mike@email.com&#10;john@email.com"
            className="h-[400px] font-mono text-sm bg-card border-border resize-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
          />
        </div>

        {/* Output Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-muted-foreground">
              Modified Output
            </label>
            {output && (
              <Button
                variant="ghost"
                size="sm"
                onClick={copyToClipboard}
                className="text-xs h-7 px-2 hover:bg-primary/10 hover:text-primary"
              >
                {copied ? (
                  <Check className="w-3 h-3 mr-1" />
                ) : (
                  <Copy className="w-3 h-3 mr-1" />
                )}
                {copied ? "Copied" : "Copy"}
              </Button>
            )}
          </div>
          <Textarea
            value={output}
            readOnly
            placeholder="Modified entries will appear here..."
            className="h-[400px] font-mono text-sm bg-muted/50 border-border resize-none"
          />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
        <Button
          onClick={processEntries}
          disabled={processing || !input.trim()}
          className="w-full sm:w-auto px-8 py-6 text-base font-semibold bg-primary text-primary-foreground hover:bg-primary/90 glow-primary transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {processing ? (
            <>
              <div className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-2" />
              Processing...
            </>
          ) : (
            <>
              <Zap className="w-5 h-5 mr-2" />
              Make Unique
              <ArrowRight className="w-4 h-4 ml-2" />
            </>
          )}
        </Button>
        
        {(input || output) && (
          <Button
            onClick={reset}
            variant="outline"
            className="w-full sm:w-auto px-6 py-6 text-base border-border hover:bg-secondary hover:text-secondary-foreground transition-all"
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset
          </Button>
        )}
      </div>
    </div>
  );
};

const StatCard = ({
  label,
  value,
  color = "default",
}: {
  label: string;
  value: number;
  color?: "default" | "success" | "warning" | "primary";
}) => {
  const colorClasses = {
    default: "text-foreground",
    success: "text-success",
    warning: "text-warning",
    primary: "text-primary glow-text",
  };

  return (
    <div className="gradient-border rounded-lg p-4 bg-card">
      <p className="text-xs text-muted-foreground mb-1">{label}</p>
      <p className={`text-2xl font-bold font-mono ${colorClasses[color]}`}>
        {value.toLocaleString()}
      </p>
    </div>
  );
};

export default DuplicateModifier;
