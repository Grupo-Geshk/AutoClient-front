// src/pages/WorkersPage.jsx
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import WorkerCard from "@/components/Workers/WorkerCard";
import { getAllWorkers } from "@/api/worker";
import AddWorkerModal from "@/components/Workers/AddWorkerModal";

export default function WorkersPage() {
  const [workers, setWorkers] = useState([]);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const load = () =>
    getAllWorkers()
      .then(setWorkers)
      .catch(console.error)
      .finally(() => setLoaded(true));
  useEffect(() => {
    load();
  }, []);

  return (
    <>
      <div className="flex items-center justify-between gap-3 mb-4">
        <p className="text-sm text-muted-foreground">
          {loaded && `${workers.length} ${workers.length === 1 ? "trabajador" : "trabajadores"}`}
        </p>
        <button
          onClick={() => setAddModalOpen(true)}
          className="pressable inline-flex items-center justify-center gap-2 h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-brand-foreground shadow-sm hover:bg-brand/90"
        >
          <Plus size={16} /> Nuevo trabajador
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
        {!loaded &&
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl border border-border bg-card p-5">
              <div className="flex gap-4">
                <div className="h-14 w-14 rounded-full bg-muted animate-pulse" />
                <div className="flex-1 space-y-2 pt-1">
                  <div className="h-5 w-1/2 rounded bg-muted animate-pulse" />
                  <div className="h-4 w-1/3 rounded bg-muted animate-pulse" />
                </div>
              </div>
            </div>
          ))}
        {loaded &&
          workers.map((worker, i) => <WorkerCard key={worker.id} worker={worker} style={{ "--i": i }} />)}
      </div>
      {loaded && workers.length === 0 && (
        <div className="animate-fade rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <p className="font-semibold">No hay trabajadores registrados</p>
          <p className="mt-1 text-sm text-muted-foreground">Agrega al equipo para asignarles servicios.</p>
        </div>
      )}

      <AddWorkerModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onWorkerAdded={load}
      />
    </>
  );
}
