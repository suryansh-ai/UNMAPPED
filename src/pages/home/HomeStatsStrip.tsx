import { motion } from "framer-motion";
import { BarChart3, Briefcase, Globe, Users } from "lucide-react";

const stats = [
  {
    icon: <Briefcase className="h-8 w-8 text-indigo-400" />,
    value: 600,
    label: "Million+ Unmapped Youth",
    postfix: "M+",
  },
  {
    icon: <Globe className="h-8 w-8 text-green-400" />,
    value: 19,
    label: "LMIC Countries",
  },
  {
    icon: <Users className="h-8 w-8 text-sky-400" />,
    value: 3,
    label: "Core Modules",
  },
  {
    icon: <BarChart3 className="h-8 w-8 text-red-400" />,
    value: 100,
    label: "Country-Agnostic",
    postfix: "%",
  },
];

export function HomeStatsStrip() {
  return (
    <section className="py-16 sm:py-24 bg-slate-900 text-white">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              className="bg-slate-800/50 rounded-xl p-6 flex flex-col items-center text-center border border-slate-700 hover:border-indigo-500 hover:bg-slate-800 transition-all duration-300 transform hover:-translate-y-1"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
            >
              <div className="bg-slate-900 p-4 rounded-full mb-4">{stat.icon}</div>
              <h3 className="text-4xl font-bold text-white">
                {stat.value}
                {stat.postfix}
              </h3>
              <p className="text-slate-400 mt-2">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

