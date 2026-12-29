import type { ShowPlan, ShowPlanInput } from "../types";
import type { Repo } from "./repo";

const KEY = "watchflow.plans.v1";

/** Demo mode: plans live in this browser's localStorage. */
export class LocalRepo implements Repo {
  mode = "local" as const;

  private read(): ShowPlan[] {
    try {
      return JSON.parse(localStorage.getItem(KEY) ?? "[]") as ShowPlan[];
    } catch {
      return [];
    }
  }

  private write(plans: ShowPlan[]) {
    localStorage.setItem(KEY, JSON.stringify(plans));
  }

  async listPlans() {
    return this.read().sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async createPlan(input: ShowPlanInput) {
    const id = crypto.randomUUID();
    this.write([...this.read(), { ...input, id, created_at: new Date().toISOString() }]);
    return id;
  }

  async updatePlan(id: string, patch: Partial<ShowPlanInput>) {
    this.write(this.read().map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  async deletePlan(id: string) {
    this.write(this.read().filter((p) => p.id !== id));
  }
}
