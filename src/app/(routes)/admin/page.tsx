export default function AdminDashboard() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Bienvenido al panel de administración de Vetsify.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-card border rounded-lg p-6">
          <p className="text-sm text-muted-foreground">Total Owners</p>
          <p className="text-2xl font-bold">--</p>
        </div>
        <div className="bg-card border rounded-lg p-6">
          <p className="text-sm text-muted-foreground">Total Patients</p>
          <p className="text-2xl font-bold">--</p>
        </div>
        <div className="bg-card border rounded-lg p-6">
          <p className="text-sm text-muted-foreground">Citas Hoy</p>
          <p className="text-2xl font-bold">--</p>
        </div>
        <div className="bg-card border rounded-lg p-6">
          <p className="text-sm text-muted-foreground">Usuarios Activos</p>
          <p className="text-2xl font-bold">--</p>
        </div>
      </div>
    </div>
  );
}
