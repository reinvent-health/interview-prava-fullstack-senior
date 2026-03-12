import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ActionIcon,
  Alert,
  Avatar,
  Badge,
  Box,
  Button,
  Center,
  Divider,
  Drawer,
  Group,
  Loader,
  Modal,
  Paper,
  ScrollArea,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  TextInput,
  Textarea,
  ThemeIcon,
  Title,
  UnstyledButton,
} from "@mantine/core";
import { useDebouncedValue, useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  IconArrowRight,
  IconEdit,
  IconHeartbeat,
  IconLayoutKanban,
  IconNotes,
  IconPlus,
  IconSearch,
  IconTrash,
  IconUserCircle,
  IconUserPlus,
} from "@tabler/icons-react";
import { api, ApiError } from "../lib/api";
import type { Note, Patient } from "../types";

type PatientEditorMode = "create" | "edit";

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong while talking to the API.";
}

export function PatientsTable() {
  const queryClient = useQueryClient();
  const [searchValue, setSearchValue] = useState("");
  const [debouncedSearch] = useDebouncedValue(searchValue, 120);
  const [selectedPatientId, setSelectedPatientId] = useState<number | null>(null);
  const [patientDrawerOpened, patientDrawerHandlers] = useDisclosure(false);
  const [patientDeleteModalOpened, patientDeleteModalHandlers] = useDisclosure(false);
  const [noteDeleteModalOpened, noteDeleteModalHandlers] = useDisclosure(false);
  const [patientEditorMode, setPatientEditorMode] = useState<PatientEditorMode>("create");
  const [patientName, setPatientName] = useState("");
  const [patientToDelete, setPatientToDelete] = useState<Patient | null>(null);
  const [draftNote, setDraftNote] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [editingNoteContent, setEditingNoteContent] = useState("");
  const [noteToDelete, setNoteToDelete] = useState<Note | null>(null);

  const cliniciansQuery = useQuery({
    queryKey: ["clinicians"],
    queryFn: api.getClinicians,
  });
  const patientsQuery = useQuery({
    queryKey: ["patients"],
    queryFn: api.getPatients,
  });
  const notesQuery = useQuery({
    queryKey: ["notes"],
    queryFn: api.getNotes,
  });

  const clinicians = cliniciansQuery.data ?? [];
  const patients = patientsQuery.data ?? [];
  const notes = notesQuery.data ?? [];
  const isInitialLoading = cliniciansQuery.isLoading || patientsQuery.isLoading || notesQuery.isLoading;
  const pageError = cliniciansQuery.error ?? patientsQuery.error ?? notesQuery.error;
  const activeClinician = clinicians.find((clinician) => clinician.id === 1) ?? clinicians[0] ?? null;

  const clinicianMap = useMemo(
    () => new Map(clinicians.map((clinician) => [clinician.id, clinician.name])),
    [clinicians]
  );

  const noteCountByPatient = useMemo(() => {
    return notes.reduce((counts, note) => {
      counts.set(note.patientId, (counts.get(note.patientId) ?? 0) + 1);
      return counts;
    }, new Map<number, number>());
  }, [notes]);

  const filteredPatients = useMemo(() => {
    const normalizedSearch = debouncedSearch.trim().toLowerCase();

    if (!normalizedSearch) {
      return patients;
    }

    return patients.filter((patient) => patient.name.toLowerCase().includes(normalizedSearch));
  }, [debouncedSearch, patients]);

  const selectedPatient = useMemo(
    () => patients.find((patient) => patient.id === selectedPatientId) ?? null,
    [patients, selectedPatientId]
  );

  const selectedPatientNotes = useMemo(() => {
    if (!selectedPatientId) {
      return [];
    }

    return notes.filter((note) => note.patientId === selectedPatientId);
  }, [notes, selectedPatientId]);

  const latestActivity = useMemo(() => {
    const activityPoints = [
      ...patients.map((patient) => patient.updatedAt),
      ...notes.map((note) => note.updatedAt),
    ].sort((left, right) => right.localeCompare(left));

    return activityPoints[0] ?? null;
  }, [notes, patients]);

  useEffect(() => {
    if (patients.length === 0) {
      setSelectedPatientId(null);
      return;
    }

    if (!selectedPatientId || !patients.some((patient) => patient.id === selectedPatientId)) {
      setSelectedPatientId(patients[0].id);
    }
  }, [patients, selectedPatientId]);

  const createPatientMutation = useMutation({
    mutationFn: api.createPatient,
    onSuccess: async (patient) => {
      notifications.show({
        color: "teal",
        title: "Patient created",
        message: `${patient.name} is ready for notes.`,
      });
      setSelectedPatientId(patient.id);
      setPatientName("");
      patientDrawerHandlers.close();
      await queryClient.invalidateQueries({ queryKey: ["patients"] });
    },
    onError: (error) => {
      notifications.show({
        color: "red",
        title: "Unable to create patient",
        message: getErrorMessage(error),
      });
    },
  });

  const updatePatientMutation = useMutation({
    mutationFn: ({ patientId, name }: { patientId: number; name: string }) =>
      api.updatePatient(patientId, { name }),
    onSuccess: async (patient) => {
      notifications.show({
        color: "teal",
        title: "Patient updated",
        message: `${patient.name} details were refreshed.`,
      });
      setSelectedPatientId(patient.id);
      setPatientName("");
      patientDrawerHandlers.close();
      await queryClient.invalidateQueries({ queryKey: ["patients"] });
    },
    onError: (error) => {
      notifications.show({
        color: "red",
        title: "Unable to update patient",
        message: getErrorMessage(error),
      });
    },
  });

  const deletePatientMutation = useMutation({
    mutationFn: api.deletePatient,
    onSuccess: async (_, patientId) => {
      notifications.show({
        color: "teal",
        title: "Patient removed",
        message: "Notes for that patient were removed as well.",
      });
      if (selectedPatientId === patientId) {
        setSelectedPatientId(null);
      }
      setPatientToDelete(null);
      patientDeleteModalHandlers.close();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["patients"] }),
        queryClient.invalidateQueries({ queryKey: ["notes"] }),
      ]);
    },
    onError: (error) => {
      notifications.show({
        color: "red",
        title: "Unable to delete patient",
        message: getErrorMessage(error),
      });
    },
  });

  const createNoteMutation = useMutation({
    mutationFn: api.createNote,
    onSuccess: async () => {
      notifications.show({
        color: "teal",
        title: "Note added",
        message: "The clinical note was saved.",
      });
      setDraftNote("");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["notes"] }),
        queryClient.invalidateQueries({ queryKey: ["patients"] }),
      ]);
    },
    onError: (error) => {
      notifications.show({
        color: "red",
        title: "Unable to save note",
        message: getErrorMessage(error),
      });
    },
  });

  const updateNoteMutation = useMutation({
    mutationFn: ({ noteId, content }: { noteId: number; content: string }) => api.updateNote(noteId, { content }),
    onSuccess: async () => {
      notifications.show({
        color: "teal",
        title: "Note updated",
        message: "Changes are live for the care team.",
      });
      setEditingNoteId(null);
      setEditingNoteContent("");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["notes"] }),
        queryClient.invalidateQueries({ queryKey: ["patients"] }),
      ]);
    },
    onError: (error) => {
      notifications.show({
        color: "red",
        title: "Unable to update note",
        message: getErrorMessage(error),
      });
    },
  });

  const deleteNoteMutation = useMutation({
    mutationFn: api.deleteNote,
    onSuccess: async () => {
      notifications.show({
        color: "teal",
        title: "Note deleted",
        message: "The timeline has been refreshed.",
      });
      setNoteToDelete(null);
      noteDeleteModalHandlers.close();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["notes"] }),
        queryClient.invalidateQueries({ queryKey: ["patients"] }),
      ]);
    },
    onError: (error) => {
      notifications.show({
        color: "red",
        title: "Unable to delete note",
        message: getErrorMessage(error),
      });
    },
  });

  function openCreatePatientDrawer() {
    setPatientEditorMode("create");
    setPatientName("");
    patientDrawerHandlers.open();
  }

  function openEditPatientDrawer(patient: Patient) {
    setPatientEditorMode("edit");
    setPatientName(patient.name);
    setSelectedPatientId(patient.id);
    patientDrawerHandlers.open();
  }

  function handlePatientSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const name = patientName.trim();

    if (!name) {
      notifications.show({
        color: "orange",
        title: "Patient name required",
        message: "Enter a patient name before saving.",
      });
      return;
    }

    if (patientEditorMode === "create") {
      createPatientMutation.mutate({ name });
      return;
    }

    if (!selectedPatient) {
      notifications.show({
        color: "orange",
        title: "No patient selected",
        message: "Select a patient before editing.",
      });
      return;
    }

    updatePatientMutation.mutate({ patientId: selectedPatient.id, name });
  }

  function handleCreateNote() {
    const content = draftNote.trim();

    if (!selectedPatient) {
      return;
    }

    if (!content) {
      notifications.show({
        color: "orange",
        title: "Note content required",
        message: "Write a short note before saving.",
      });
      return;
    }

    createNoteMutation.mutate({
      patientId: selectedPatient.id,
      content,
    });
  }

  function handleUpdateNote(noteId: number) {
    const content = editingNoteContent.trim();

    if (!content) {
      notifications.show({
        color: "orange",
        title: "Note content required",
        message: "Keep some content in the note before saving.",
      });
      return;
    }

    updateNoteMutation.mutate({ noteId, content });
  }

  function openPatientDeleteModal(patient: Patient) {
    setPatientToDelete(patient);
    patientDeleteModalHandlers.open();
  }

  function openNoteDeleteModal(note: Note) {
    setNoteToDelete(note);
    noteDeleteModalHandlers.open();
  }

  const busyPatientMutation = createPatientMutation.isPending || updatePatientMutation.isPending;

  return (
    <Box className="workspace-root">
      <Stack gap="xl" className="workspace-shell">
        <Paper radius={32} p="xl" className="workspace-hero">
          <Stack gap="xl">
            <Group justify="space-between" align="flex-start" gap="lg">
              <Stack gap="sm">
                <Text className="hero-eyebrow">Prava Care Desk</Text>
                <Title order={1} style={{ fontSize: "clamp(2.5rem, 4vw, 4rem)" }} maw={880}>
                  Patient flow and notes in one calm workspace.
                </Title>
                <Text size="lg" className="hero-copy">
                  Review the active roster, manage patient records, and keep a clean note timeline without leaving
                  the screen.
                </Text>
              </Stack>

              <Paper radius={24} p="md" className="hero-stat" maw={280}>
                <Stack gap={8}>
                  <Group gap="xs">
                    <ThemeIcon color="teal" radius="xl" variant="light">
                      <IconHeartbeat size={18} />
                    </ThemeIcon>
                    <Text fw={700}>Active clinician</Text>
                  </Group>
                  <Text fw={700} size="lg">
                    {activeClinician?.name ?? "Loading clinician..."}
                  </Text>
                  <Text c="dimmed" size="sm">
                    Fixed author for all new notes in this v1 workspace.
                  </Text>
                </Stack>
              </Paper>
            </Group>

            <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
              <Paper p="md" radius={24} className="hero-stat">
                <Group justify="space-between">
                  <Stack gap={4}>
                    <Text c="dimmed" size="sm">
                      Patients
                    </Text>
                    <Title order={2}>{patients.length}</Title>
                  </Stack>
                  <ThemeIcon size={44} radius="xl" color="teal">
                    <IconLayoutKanban size={22} />
                  </ThemeIcon>
                </Group>
              </Paper>

              <Paper p="md" radius={24} className="hero-stat">
                <Group justify="space-between">
                  <Stack gap={4}>
                    <Text c="dimmed" size="sm">
                      Notes on deck
                    </Text>
                    <Title order={2}>{notes.length}</Title>
                  </Stack>
                  <ThemeIcon size={44} radius="xl" color="orange">
                    <IconNotes size={22} />
                  </ThemeIcon>
                </Group>
              </Paper>

              <Paper p="md" radius={24} className="hero-stat">
                <Stack gap={4}>
                  <Text c="dimmed" size="sm">
                    Latest activity
                  </Text>
                  <Text fw={700} size="lg">
                    {latestActivity ? formatDateTime(latestActivity) : "No activity yet"}
                  </Text>
                  <Text c="dimmed" size="sm">
                    Updated from patient and note timestamps.
                  </Text>
                </Stack>
              </Paper>
            </SimpleGrid>
          </Stack>
        </Paper>

        {pageError ? (
          <Alert color="red" radius="xl" title="Workspace unavailable" variant="light">
            {getErrorMessage(pageError)}
          </Alert>
        ) : null}

        <div className="workspace-grid">
          <Paper radius={30} p="lg" className="panel roster-panel">
            <Stack gap="lg" h="100%">
              <Group justify="space-between" align="flex-start" gap="sm">
                <Stack gap={2}>
                  <Text size="sm" fw={700} c="dimmed" tt="uppercase" lts="0.16em">
                    Patient roster
                  </Text>
                  <Title order={3}>Search, select, and manage patients</Title>
                </Stack>

                <Button leftSection={<IconUserPlus size={18} />} onClick={openCreatePatientDrawer} radius="xl">
                  New patient
                </Button>
              </Group>

              <TextInput
                value={searchValue}
                onChange={(event) => setSearchValue(event.currentTarget.value)}
                placeholder="Search by patient name"
                leftSection={<IconSearch size={16} />}
                radius="xl"
                size="md"
              />

              <ScrollArea className="panel-scroll" offsetScrollbars>
                <Stack gap="sm" pr="xs">
                  {isInitialLoading ? (
                    Array.from({ length: 4 }).map((_, index) => (
                      <Paper key={index} p="md" radius="xl">
                        <Stack gap="xs">
                          <Skeleton height={18} width="60%" radius="xl" />
                          <Skeleton height={14} width="40%" radius="xl" />
                        </Stack>
                      </Paper>
                    ))
                  ) : filteredPatients.length > 0 ? (
                    filteredPatients.map((patient) => {
                      const isSelected = patient.id === selectedPatientId;

                      return (
                        <UnstyledButton
                          key={patient.id}
                          onClick={() => setSelectedPatientId(patient.id)}
                          className="patient-card"
                          data-selected={isSelected}
                        >
                          <Group justify="space-between" align="flex-start" gap="sm" wrap="nowrap">
                            <Group gap="sm" wrap="nowrap">
                              <Avatar color={isSelected ? "teal" : "gray"} radius="xl" variant="light">
                                {patient.name
                                  .split(" ")
                                  .map((segment) => segment[0])
                                  .join("")
                                  .slice(0, 2)}
                              </Avatar>
                              <Stack gap={4}>
                                <Text fw={700}>{patient.name}</Text>
                                <Text size="sm" c="dimmed">
                                  Updated {formatDateTime(patient.updatedAt)}
                                </Text>
                              </Stack>
                            </Group>

                            <Stack gap={8} align="flex-end">
                              <Badge radius="xl" color={isSelected ? "teal" : "gray"} variant="light">
                                {noteCountByPatient.get(patient.id) ?? 0} notes
                              </Badge>
                              {isSelected ? <IconArrowRight size={16} color="#2f6f66" /> : null}
                            </Stack>
                          </Group>
                        </UnstyledButton>
                      );
                    })
                  ) : (
                    <Center className="empty-state" style={{ borderRadius: 24 }}>
                      <Stack align="center" gap="xs">
                        <ThemeIcon size={52} radius="xl" variant="light" color="orange">
                          <IconSearch size={24} />
                        </ThemeIcon>
                        <Title order={4}>No patients match this search</Title>
                        <Text c="dimmed" ta="center" maw={260}>
                          Clear the filter or create a new patient to continue the flow.
                        </Text>
                        <Button variant="light" radius="xl" onClick={() => setSearchValue("")}>
                          Clear search
                        </Button>
                      </Stack>
                    </Center>
                  )}
                </Stack>
              </ScrollArea>
            </Stack>
          </Paper>

          <Paper radius={30} p="lg" className="panel detail-panel">
            {isInitialLoading ? (
              <Stack gap="md">
                <Skeleton height={28} width="40%" radius="xl" />
                <Skeleton height={110} radius="xl" />
                <Skeleton height={150} radius="xl" />
                <Skeleton height={150} radius="xl" />
              </Stack>
            ) : selectedPatient ? (
              <Stack gap="lg" h="100%">
                <Group justify="space-between" align="flex-start" gap="md">
                  <Group gap="md" wrap="nowrap">
                    <Avatar size={60} radius="xl" color="teal">
                      {selectedPatient.name
                        .split(" ")
                        .map((segment) => segment[0])
                        .join("")
                        .slice(0, 2)}
                    </Avatar>
                    <Stack gap={4}>
                      <Group gap="xs">
                        <Title order={2}>{selectedPatient.name}</Title>
                        <Badge radius="xl" color="teal" variant="light">
                          {selectedPatientNotes.length} notes
                        </Badge>
                      </Group>
                      <Text c="dimmed">
                        Added {formatDateTime(selectedPatient.createdAt)} · Last updated {formatDateTime(selectedPatient.updatedAt)}
                      </Text>
                    </Stack>
                  </Group>

                  <Group gap="xs">
                    <Button
                      variant="light"
                      radius="xl"
                      leftSection={<IconEdit size={16} />}
                      onClick={() => openEditPatientDrawer(selectedPatient)}
                    >
                      Edit patient
                    </Button>
                    <Button
                      color="red"
                      radius="xl"
                      variant="light"
                      leftSection={<IconTrash size={16} />}
                      onClick={() => openPatientDeleteModal(selectedPatient)}
                    >
                      Delete
                    </Button>
                  </Group>
                </Group>

                <Divider color="rgba(143, 157, 151, 0.35)" />

                <Paper radius={28} p="lg" className="composer-card">
                  <Stack gap="md">
                    <Group justify="space-between" align="flex-start" gap="sm">
                      <Stack gap={2}>
                        <Text size="sm" fw={700} c="dimmed" tt="uppercase" lts="0.16em">
                          New note
                        </Text>
                        <Title order={4}>Capture the latest patient update</Title>
                      </Stack>
                      <Badge radius="xl" color="teal" variant="filled">
                        {activeClinician?.name ?? "Clinician 1"}
                      </Badge>
                    </Group>

                    <Textarea
                      value={draftNote}
                      onChange={(event) => setDraftNote(event.currentTarget.value)}
                      placeholder="Summarize the visit, follow-up, medication changes, or care plan."
                      minRows={4}
                      autosize
                      radius="xl"
                    />

                    <Group justify="space-between">
                      <Text size="sm" c="dimmed">
                        Notes post immediately to the patient timeline.
                      </Text>
                      <Button
                        onClick={handleCreateNote}
                        leftSection={<IconPlus size={18} />}
                        radius="xl"
                        loading={createNoteMutation.isPending}
                      >
                        Save note
                      </Button>
                    </Group>
                  </Stack>
                </Paper>

                <Stack gap="md" style={{ flex: 1 }}>
                  <Group justify="space-between">
                    <Stack gap={2}>
                      <Text size="sm" fw={700} c="dimmed" tt="uppercase" lts="0.16em">
                        Timeline
                      </Text>
                      <Title order={4}>Clinical notes</Title>
                    </Stack>
                    {notesQuery.isFetching ? <Loader size="sm" color="teal" /> : null}
                  </Group>

                  <ScrollArea className="panel-scroll" offsetScrollbars>
                    <Stack gap="md" pr="xs">
                      {selectedPatientNotes.length > 0 ? (
                        selectedPatientNotes.map((note) => {
                          const isEditing = editingNoteId === note.id;

                          return (
                            <Paper key={note.id} radius={26} p="lg" className="note-card">
                              <Stack gap="md">
                                <Group justify="space-between" align="flex-start" gap="md">
                                  <Stack gap={4}>
                                    <Group gap="xs">
                                      <ThemeIcon radius="xl" variant="light" color="teal">
                                        <IconUserCircle size={18} />
                                      </ThemeIcon>
                                      <Text fw={700}>
                                        {clinicianMap.get(note.clinicianId) ?? `Clinician ${note.clinicianId}`}
                                      </Text>
                                      {note.clinicianId === activeClinician?.id ? (
                                        <Badge radius="xl" variant="light" color="teal">
                                          Fixed author
                                        </Badge>
                                      ) : null}
                                    </Group>
                                    <Text size="sm" c="dimmed">
                                      Updated {formatDateTime(note.updatedAt)}
                                    </Text>
                                  </Stack>

                                  <Group gap={6}>
                                    <ActionIcon
                                      aria-label="Edit note"
                                      color="teal"
                                      variant="subtle"
                                      radius="xl"
                                      onClick={() => {
                                        setEditingNoteId(note.id);
                                        setEditingNoteContent(note.content);
                                      }}
                                    >
                                      <IconEdit size={18} />
                                    </ActionIcon>
                                    <ActionIcon
                                      aria-label="Delete note"
                                      color="red"
                                      variant="subtle"
                                      radius="xl"
                                      onClick={() => openNoteDeleteModal(note)}
                                    >
                                      <IconTrash size={18} />
                                    </ActionIcon>
                                  </Group>
                                </Group>

                                {isEditing ? (
                                  <Stack gap="sm">
                                    <Textarea
                                      value={editingNoteContent}
                                      onChange={(event) => setEditingNoteContent(event.currentTarget.value)}
                                      minRows={4}
                                      autosize
                                      radius="xl"
                                    />
                                    <Group justify="flex-end">
                                      <Button
                                        variant="subtle"
                                        radius="xl"
                                        onClick={() => {
                                          setEditingNoteId(null);
                                          setEditingNoteContent("");
                                        }}
                                      >
                                        Cancel
                                      </Button>
                                      <Button
                                        radius="xl"
                                        onClick={() => handleUpdateNote(note.id)}
                                        loading={updateNoteMutation.isPending}
                                      >
                                        Save changes
                                      </Button>
                                    </Group>
                                  </Stack>
                                ) : (
                                  <Text style={{ whiteSpace: "pre-wrap" }}>{note.content}</Text>
                                )}
                              </Stack>
                            </Paper>
                          );
                        })
                      ) : (
                        <Center className="empty-state" style={{ borderRadius: 24 }}>
                          <Stack align="center" gap="xs">
                            <ThemeIcon size={52} radius="xl" variant="light" color="teal">
                              <IconNotes size={24} />
                            </ThemeIcon>
                            <Title order={4}>No notes yet</Title>
                            <Text c="dimmed" ta="center" maw={280}>
                              Start the timeline with a concise clinical note for this patient.
                            </Text>
                          </Stack>
                        </Center>
                      )}
                    </Stack>
                  </ScrollArea>
                </Stack>
              </Stack>
            ) : (
              <Center className="empty-state" style={{ borderRadius: 24, flex: 1 }}>
                <Stack align="center" gap="xs">
                  <ThemeIcon size={52} radius="xl" variant="light" color="teal">
                    <IconUserCircle size={24} />
                  </ThemeIcon>
                  <Title order={4}>Select or create a patient</Title>
                  <Text c="dimmed" ta="center" maw={300}>
                    Patient details and notes will appear here once a record is selected.
                  </Text>
                  <Button radius="xl" leftSection={<IconPlus size={18} />} onClick={openCreatePatientDrawer}>
                    Create patient
                  </Button>
                </Stack>
              </Center>
            )}
          </Paper>
        </div>
      </Stack>

      <Drawer
        opened={patientDrawerOpened}
        onClose={() => {
          setPatientName("");
          patientDrawerHandlers.close();
        }}
        position="right"
        size="md"
        radius="xl"
        title={patientEditorMode === "create" ? "Create patient" : "Edit patient"}
      >
        <form onSubmit={handlePatientSubmit}>
          <Stack gap="md">
            <TextInput
              label="Patient name"
              placeholder="Enter the patient's full name"
              value={patientName}
              onChange={(event) => setPatientName(event.currentTarget.value)}
              radius="xl"
              autoFocus
            />

            <Alert radius="xl" variant="light" color="teal" title="Workflow note">
              Saving here updates the patient roster immediately.
            </Alert>

            <Group justify="flex-end">
              <Button
                variant="subtle"
                radius="xl"
                onClick={() => {
                  setPatientName("");
                  patientDrawerHandlers.close();
                }}
              >
                Cancel
              </Button>
              <Button type="submit" radius="xl" loading={busyPatientMutation}>
                {patientEditorMode === "create" ? "Create patient" : "Save changes"}
              </Button>
            </Group>
          </Stack>
        </form>
      </Drawer>

      <Modal
        opened={patientDeleteModalOpened}
        onClose={() => {
          setPatientToDelete(null);
          patientDeleteModalHandlers.close();
        }}
        title="Delete patient"
        centered
        radius="xl"
      >
        <Stack gap="lg">
          <Text>
            Delete <strong>{patientToDelete?.name ?? "this patient"}</strong> and permanently remove all linked
            notes.
          </Text>
          <Group justify="flex-end">
            <Button
              variant="subtle"
              radius="xl"
              onClick={() => {
                setPatientToDelete(null);
                patientDeleteModalHandlers.close();
              }}
            >
              Cancel
            </Button>
            <Button
              color="red"
              radius="xl"
              loading={deletePatientMutation.isPending}
              onClick={() => {
                if (patientToDelete) {
                  deletePatientMutation.mutate(patientToDelete.id);
                }
              }}
            >
              Delete patient
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal
        opened={noteDeleteModalOpened}
        onClose={() => {
          setNoteToDelete(null);
          noteDeleteModalHandlers.close();
        }}
        title="Delete note"
        centered
        radius="xl"
      >
        <Stack gap="lg">
          <Text>Delete this note from the patient timeline.</Text>
          {noteToDelete ? (
            <Paper p="md" radius="xl" withBorder>
              <Text lineClamp={4}>{noteToDelete.content}</Text>
            </Paper>
          ) : null}
          <Group justify="flex-end">
            <Button
              variant="subtle"
              radius="xl"
              onClick={() => {
                setNoteToDelete(null);
                noteDeleteModalHandlers.close();
              }}
            >
              Cancel
            </Button>
            <Button
              color="red"
              radius="xl"
              loading={deleteNoteMutation.isPending}
              onClick={() => {
                if (noteToDelete) {
                  deleteNoteMutation.mutate(noteToDelete.id);
                }
              }}
            >
              Delete note
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Box>
  );
}
