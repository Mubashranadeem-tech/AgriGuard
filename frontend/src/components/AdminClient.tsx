"use client";

import React, { useEffect, useState } from "react";
import {
  BookOpen,
  Cpu,
  Layers,
  Plus,
  ScanSearch,
  Trash2,
  Users,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Sidebar } from "@/components/Sidebar";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { StatCard } from "@/components/StatCard";
import { ChartCard } from "@/components/ChartCard";
import { FormInput } from "@/components/FormInput";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, ApiError } from "@/lib/api";
import type {
  AdminOverview,
  ModelInfo,
  PestKnowledge,
  UserPublic,
} from "@/lib/types";

export function AdminClient() {
  const { user } = useAuth();

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<UserPublic[]>([]);
  const [pests, setPests] = useState<PestKnowledge[]>([]);
  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [scientificName, setScientificName] = useState("");
  const [description, setDescription] = useState("");
  const [affectedCrops, setAffectedCrops] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [potentialDamage, setPotentialDamage] = useState("");
  const [preventionMethods, setPreventionMethods] = useState("");
  const [protectionGuidance, setProtectionGuidance] = useState("");
  const [sources, setSources] = useState("");
  const [savingPest, setSavingPest] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, usr, kb, mod] = await Promise.all([
        apiFetch<AdminOverview>("/api/admin/overview"),
        apiFetch<UserPublic[]>("/api/admin/users"),
        apiFetch<PestKnowledge[]>("/api/pests"),
        apiFetch<ModelInfo>("/api/model/info"),
      ]);
      setOverview(ov);
      setUsers(usr);
      setPests(kb);
      setModelInfo(mod);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load admin analytics."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === "admin") {
      void loadAll();
    }
  }, [user]);

  const handleToggleUserActive = async (target: UserPublic) => {
    try {
      const updated = await apiFetch<UserPublic>(
        `/api/admin/users/${target.id}`,
        {
          method: "PUT",
          body: JSON.stringify({ is_active: !target.is_active }),
        }
      );
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to update user.");
    }
  };

  const handleToggleUserRole = async (target: UserPublic) => {
    const nextRole = target.role === "admin" ? "farmer" : "admin";
    try {
      const updated = await apiFetch<UserPublic>(
        `/api/admin/users/${target.id}`,
        {
          method: "PUT",
          body: JSON.stringify({ role: nextRole }),
        }
      );
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to change role.");
    }
  };

  const handleCreatePest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPest(true);
    setError(null);
    const splitCsv = (val: string) =>
      val
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);
    const splitLines = (val: string) =>
      val
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean);

    try {
      const created = await apiFetch<PestKnowledge>("/api/pests", {
        method: "POST",
        body: JSON.stringify({
          slug: slug.trim().toLowerCase(),
          name: name.trim(),
          scientific_name: scientificName.trim() || null,
          model_supported: false,
          description: description.trim(),
          affected_crops: splitCsv(affectedCrops),
          symptoms: splitLines(symptoms),
          potential_damage: potentialDamage.trim(),
          prevention_methods: splitLines(preventionMethods),
          protection_guidance: splitLines(protectionGuidance),
          sources: splitCsv(sources),
        }),
      });
      setPests((prev) => [created, ...prev]);
      setSlug("");
      setName("");
      setScientificName("");
      setDescription("");
      setAffectedCrops("");
      setSymptoms("");
      setPotentialDamage("");
      setPreventionMethods("");
      setProtectionGuidance("");
      setSources("");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to add pest record."
      );
    } finally {
      setSavingPest(false);
    }
  };

  const handleDeletePest = async (pestId: string) => {
    try {
      await apiFetch(`/api/pests/${pestId}`, { method: "DELETE" });
      setPests((prev) => prev.filter((p) => p.id !== pestId));
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not delete record."
      );
    }
  };

  return (
    <ProtectedRoute requireAdmin>
      <div className="min-h-screen bg-[#F7F9F5]">
        <Navbar />
        <div className="flex flex-col lg:flex-row">
          <Sidebar />
          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl space-y-8">
              <div>
                <h1 className="text-2xl font-bold text-[#18222F]">
                  System Analytics &amp; Knowledge Management
                </h1>
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  title="Registered Users"
                  value={loading ? "—" : overview?.total_users ?? 0}
                  subtitle="Farmers & admins in MongoDB"
                  icon={Users}
                />
                <StatCard
                  title="Total Insect Scans"
                  value={loading ? "—" : overview?.total_scans ?? 0}
                  subtitle="Stored inference records"
                  icon={ScanSearch}
                />
                <StatCard
                  title="Supported Classes"
                  value={loading ? "—" : overview?.supported_categories_count ?? modelInfo?.num_classes ?? "—"}
                  subtitle="IP102 pest categories"
                  icon={Layers}
                  accent="slate"
                />
                <StatCard
                  title="Knowledge Records"
                  value={loading ? "—" : pests.length}
                  subtitle="Verified pest entries"
                  icon={BookOpen}
                />
              </div>

              <div className="grid gap-6 lg:grid-cols-3">
                <ChartCard
                  title="Insect Scan Distribution"
                  subtitle="Live counts by predicted class"
                  type="bar"
                  data={overview?.insect_distribution || []}
                  dataKey="count"
                  primaryLabel="Scans"
                />
                <ChartCard
                  title="Monthly Scan Activity"
                  subtitle="Scans grouped by YYYY-MM"
                  type="line"
                  data={overview?.monthly_activity || []}
                  dataKey="count"
                  primaryLabel="Monthly Scans"
                />
                <ChartCard
                  title="Crop Distribution"
                  subtitle="Associated crops across scans"
                  type="pie"
                  data={overview?.crop_distribution || []}
                  dataKey="count"
                  primaryLabel="Crop Scans"
                />
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                <div className="rounded-2xl border border-[#DDE6DC] bg-white p-6 lg:col-span-5">
                  <h2 className="flex items-center gap-2 text-base font-bold text-[#143628]">
                    <Cpu className="h-4 w-4" />
                    ResNet-50 Model Information
                  </h2>
                  {modelInfo ? (
                    <dl className="mt-4 space-y-2.5 text-xs">
                      <div className="flex justify-between gap-2 rounded-lg bg-[#F7F9F5] px-3 py-2">
                        <dt className="text-[#52606D]">Status</dt>
                        <dd className="font-semibold text-[#143628]">
                          {modelInfo.loaded ? "Loaded in Memory" : "Not Loaded"}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2 rounded-lg bg-[#F7F9F5] px-3 py-2">
                        <dt className="text-[#52606D]">Architecture</dt>
                        <dd className="font-semibold text-[#18222F]">
                          {modelInfo.architecture} ({modelInfo.num_classes} classes)
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2 rounded-lg bg-[#F7F9F5] px-3 py-2">
                        <dt className="text-[#52606D]">Input Size</dt>
                        <dd className="font-semibold text-[#18222F]">
                          {modelInfo.input_size}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2 rounded-lg bg-[#F7F9F5] px-3 py-2">
                        <dt className="text-[#52606D]">Confidence Threshold</dt>
                        <dd className="font-semibold text-[#18222F]">
                          {(modelInfo.confidence_threshold * 100).toFixed(0)}%
                        </dd>
                      </div>
                      <div className="rounded-lg bg-[#ECF4EE] p-3 text-[#3E4C59]">
                        <p className="font-semibold text-[#143628]">
                          Checkpoint Metadata
                        </p>
                        <pre className="mt-1 overflow-x-auto text-[11px]">
                          {JSON.stringify(modelInfo.checkpoint_metadata, null, 2)}
                        </pre>
                      </div>
                    </dl>
                  ) : (
                    <p className="mt-3 text-xs text-[#52606D]">
                      Loading model info...
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-[#DDE6DC] bg-white p-6 lg:col-span-7">
                  <h2 className="text-base font-bold text-[#143628]">
                    Recent Scan Activity
                  </h2>
                  {!overview?.recent_scans.length ? (
                    <p className="mt-4 text-sm text-[#52606D]">
                      No scan activity recorded in MongoDB yet.
                    </p>
                  ) : (
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#DDE6DC] text-[#52606D]">
                            <th className="py-2 pr-3">Farmer</th>
                            <th className="py-2 pr-3">Prediction</th>
                            <th className="py-2 pr-3">Confidence</th>
                            <th className="py-2 pr-3">Crop</th>
                            <th className="py-2">Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {overview.recent_scans.map((s) => (
                            <tr
                              key={s.id}
                              className="border-b border-[#ECF4EE] text-[#18222F]"
                            >
                              <td className="py-2.5 pr-3 font-medium">
                                {s.user_name || s.user_id.slice(-6)}
                              </td>
                              <td className="py-2.5 pr-3">{s.predicted_label}</td>
                              <td className="py-2.5 pr-3">
                                {(s.confidence * 100).toFixed(1)}%
                              </td>
                              <td className="py-2.5 pr-3">
                                {s.crop_name || "—"}
                              </td>
                              <td className="py-2.5 text-[#52606D]">
                                {new Date(s.created_at).toLocaleDateString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-[#DDE6DC] bg-white p-6">
                <h2 className="text-base font-bold text-[#143628]">
                  User Management ({users.length})
                </h2>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#DDE6DC] text-[#52606D]">
                        <th className="py-2 pr-3">Name</th>
                        <th className="py-2 pr-3">Email</th>
                        <th className="py-2 pr-3">Location</th>
                        <th className="py-2 pr-3">Role</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u) => (
                        <tr
                          key={u.id}
                          className="border-b border-[#ECF4EE] text-[#18222F]"
                        >
                          <td className="py-2.5 pr-3 font-medium">
                            {u.full_name}
                          </td>
                          <td className="py-2.5 pr-3">{u.email}</td>
                          <td className="py-2.5 pr-3">{u.location}</td>
                          <td className="py-2.5 pr-3 font-semibold uppercase">
                            {u.role}
                          </td>
                          <td className="py-2.5 pr-3">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                u.is_active
                                  ? "bg-[#E2F0E6] text-[#143628]"
                                  : "bg-red-100 text-red-700"
                              }`}
                            >
                              {u.is_active ? "Active" : "Disabled"}
                            </span>
                          </td>
                          <td className="flex gap-2 py-2.5">
                            <button
                              type="button"
                              disabled={u.id === user?.id}
                              onClick={() => void handleToggleUserRole(u)}
                              className="rounded-lg border border-[#D4E4D7] px-2.5 py-1 font-medium text-[#143628] hover:bg-[#ECF4EE] disabled:opacity-40"
                            >
                              Make {u.role === "admin" ? "Farmer" : "Admin"}
                            </button>
                            <button
                              type="button"
                              disabled={u.id === user?.id}
                              onClick={() => void handleToggleUserActive(u)}
                              className="rounded-lg border border-[#D4E4D7] px-2.5 py-1 font-medium text-[#52606D] hover:bg-gray-100 disabled:opacity-40"
                            >
                              {u.is_active ? "Deactivate" : "Activate"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                <form
                  onSubmit={handleCreatePest}
                  className="space-y-3 rounded-2xl border border-[#DDE6DC] bg-white p-6 lg:col-span-5"
                >
                  <h2 className="flex items-center gap-2 text-base font-bold text-[#143628]">
                    <Plus className="h-4 w-4" />
                    Add Knowledge Base Record
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <FormInput
                      label="Slug"
                      name="slug"
                      value={slug}
                      onChange={setSlug}
                      placeholder="e.g. fall-armyworm"
                      required
                    />
                    <FormInput
                      label="Common Name"
                      name="name"
                      value={name}
                      onChange={setName}
                      placeholder="e.g. Fall Armyworm"
                      required
                    />
                  </div>
                  <FormInput
                    label="Scientific Name"
                    name="scientific_name"
                    value={scientificName}
                    onChange={setScientificName}
                    placeholder="e.g. Spodoptera frugiperda"
                  />
                  <FormInput
                    label="Description"
                    name="description"
                    value={description}
                    onChange={setDescription}
                    multiline
                    rows={2}
                    required
                  />
                  <FormInput
                    label="Affected Crops (comma-separated)"
                    name="affected_crops"
                    value={affectedCrops}
                    onChange={setAffectedCrops}
                    placeholder="Maize, Sorghum, Rice"
                  />
                  <FormInput
                    label="Symptoms (one per line)"
                    name="symptoms"
                    value={symptoms}
                    onChange={setSymptoms}
                    multiline
                    rows={2}
                  />
                  <FormInput
                    label="Potential Damage"
                    name="potential_damage"
                    value={potentialDamage}
                    onChange={setPotentialDamage}
                    required
                  />
                  <FormInput
                    label="Prevention Methods (one per line)"
                    name="prevention_methods"
                    value={preventionMethods}
                    onChange={setPreventionMethods}
                    multiline
                    rows={2}
                  />
                  <FormInput
                    label="Safe Protection Guidance (one per line)"
                    name="protection_guidance"
                    value={protectionGuidance}
                    onChange={setProtectionGuidance}
                    multiline
                    rows={2}
                  />
                  <FormInput
                    label="Sources (comma-separated)"
                    name="sources"
                    value={sources}
                    onChange={setSources}
                    placeholder="FAO, CABI PlantwisePlus"
                  />
                  <button
                    type="submit"
                    disabled={savingPest}
                    className="w-full rounded-xl bg-[#1B4332] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2D6A4F] disabled:opacity-60"
                  >
                    {savingPest ? "Adding..." : "Save Pest Record"}
                  </button>
                </form>

                <div className="rounded-2xl border border-[#DDE6DC] bg-white p-6 lg:col-span-7">
                  <h2 className="text-base font-bold text-[#143628]">
                    Knowledge Base Records ({pests.length})
                  </h2>
                  <div className="mt-4 space-y-2.5">
                    {pests.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#DDE6DC] bg-[#F7F9F5] px-4 py-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-[#18222F]">
                            {p.name}{" "}
                            {p.model_supported && (
                              <span className="ml-1 rounded bg-[#E2F0E6] px-1.5 py-0.5 text-[10px] text-[#143628]">
                                IP102 #{p.ip102_class_id}
                              </span>
                            )}
                          </p>
                          <p className="truncate text-[#52606D]">
                            {p.affected_crops.join(", ")}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeletePest(p.id)}
                          className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                          aria-label={`Delete ${p.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
