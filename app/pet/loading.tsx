export default function PetLoading() {
  return (
    <div className="min-h-screen bg-[#F6F3EC] px-4 py-6 dark:bg-[#151922] sm:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="h-9 w-32 rounded-full bg-[#EAE2D4] dark:bg-[#232A3A]" />
        <div className="mt-6 grid grid-cols-1 gap-7 lg:grid-cols-12">
          <div className="bubble-card h-[520px] rounded-[36px] p-6 lg:col-span-7">
            <div className="h-8 w-40 rounded-full bg-[#EFEAE0] dark:bg-[#262E40]" />
            <div className="bubble-inset mt-5 h-[360px] rounded-[28px]" />
          </div>
          <div className="bubble-card h-[420px] rounded-[36px] p-6 lg:col-span-5">
            <div className="h-6 w-48 rounded-full bg-[#EFEAE0] dark:bg-[#262E40]" />
            <div className="mt-6 space-y-5">
              <div className="h-8 rounded-full bg-[#EFEAE0] dark:bg-[#262E40]" />
              <div className="h-8 rounded-full bg-[#EFEAE0] dark:bg-[#262E40]" />
              <div className="h-8 rounded-full bg-[#EFEAE0] dark:bg-[#262E40]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
