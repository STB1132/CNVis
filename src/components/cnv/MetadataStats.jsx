import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Layers, Users, Dna, BarChart3, Hash } from 'lucide-react';

function StatCard({ icon: Icon, label, value, sub, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="flex items-center gap-3 rounded-xl border bg-card p-3 shadow-sm"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon size={18} />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className="text-lg font-bold leading-tight">{value}</p>
        {sub && <p className="truncate text-[10px] text-muted-foreground">{sub}</p>}
      </div>
    </motion.div>
  );
}

export default function MetadataStats({ variants }) {
  const stats = useMemo(() => {
    const total = variants.length;
    const patients = new Set();
    const variantKeys = new Set();
    const classes = new Set();

    variants.forEach(v => {
      const ann = v.annotations || {};
      const pid = ann.patient_id || v.source || 'Unknown';
      patients.add(pid);
      variantKeys.add(`${v.chromosome}:${v.start}-${v.end}`);
      classes.add(v.type);
    });

    const numPatients = patients.size;
    const avgPerPatient = numPatients > 0 ? (total / numPatients).toFixed(1) : '0';

    return {
      total,
      unique: variantKeys.size,
      patients: numPatients,
      classes: classes.size,
      classList: [...classes].join(', '),
      avgPerPatient,
    };
  }, [variants]);

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      <StatCard icon={Hash} label="Total variants" value={stats.total} delay={0} />
      <StatCard icon={Dna} label="Unique variants" value={stats.unique} delay={0.04} />
      <StatCard icon={Layers} label="Variant classes" value={stats.classes} sub={stats.classList} delay={0.08} />
      <StatCard icon={Users} label="Patients" value={stats.patients} delay={0.12} />
      <StatCard icon={BarChart3} label="Avg / patient" value={stats.avgPerPatient} delay={0.16} />
    </div>
  );
}