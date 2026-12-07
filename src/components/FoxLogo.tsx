import { FoxFace } from "../ui";

export default function FoxLogo() {
  return (
    <div className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
      <span className="grid h-8 w-8 place-items-center rounded-xl bg-fox-espresso">
        <FoxFace className="h-6 w-6 text-orange-400" accent="#26130A" />
      </span>
      Tickly<span className="-ml-1.5 text-orange-400">.</span>
    </div>
  );
}
