import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  Plus, Check, CheckCircle, Circle, Trash2, Mic, MicOff,
  Square, Clock, Stethoscope, HelpCircle, FileText
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useRef, useEffect } from "react";

interface Props {
  personId: string;
  userId: string;
}

export function JourneyDoctorVisit({ personId, userId }: Props) {
  const queryClient = useQueryClient();
  const [newQuestion, setNewQuestion] = useState("");
  const [newNote, setNewNote] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [hasRecordingPermission, setHasRecordingPermission] = useState<boolean | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["doctor_items", personId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wellness_doctor_items")
        .select("*")
        .eq("person_id", personId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const questions = items.filter((i: any) => i.item_type === "question");
  const notes = items.filter((i: any) => i.item_type === "note");
  const recordings = items.filter((i: any) => i.item_type === "recording");

  const addItem = useMutation({
    mutationFn: async (params: { item_type: string; content: string; recording_url?: string; recording_duration_seconds?: number }) => {
      const { error } = await supabase
        .from("wellness_doctor_items")
        .insert({
          person_id: personId,
          user_id: userId,
          item_type: params.item_type,
          content: params.content,
          recording_url: params.recording_url || null,
          recording_duration_seconds: params.recording_duration_seconds || null,
          sort_order: items.length,
        });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["doctor_items", personId] }),
  });

  const toggleAnswered = useMutation({
    mutationFn: async ({ id, is_answered }: { id: string; is_answered: boolean }) => {
      const { error } = await supabase
        .from("wellness_doctor_items")
        .update({ is_answered })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["doctor_items", personId] }),
  });

  const updateNotes = useMutation({
    mutationFn: async ({ id, answer_notes }: { id: string; answer_notes: string }) => {
      const { error } = await supabase
        .from("wellness_doctor_items")
        .update({ answer_notes })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["doctor_items", personId] }),
  });

  const deleteItem = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("wellness_doctor_items")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["doctor_items", personId] }),
  });

  const handleAddQuestion = () => {
    if (!newQuestion.trim()) return;
    addItem.mutate({ item_type: "question", content: newQuestion.trim() });
    setNewQuestion("");
    toast.success("Question added");
  };

  const handleAddNote = () => {
    if (!newNote.trim()) return;
    addItem.mutate({ item_type: "note", content: newNote.trim() });
    setNewNote("");
    toast.success("Note saved");
  };

  // Audio recording
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setHasRecordingPermission(true);
      const mediaRecorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const duration = recordingTime;

        // Upload to storage
        const filename = `${userId}/${personId}/${Date.now()}.webm`;
        const { error: uploadErr } = await supabase.storage
          .from("wellness-recordings")
          .upload(filename, blob, { contentType: "audio/webm" });

        if (uploadErr) {
          toast.error("Failed to save recording");
          return;
        }

        const { data: urlData } = supabase.storage
          .from("wellness-recordings")
          .getPublicUrl(filename);

        addItem.mutate({
          item_type: "recording",
          content: `Doctor visit recording — ${Math.floor(duration / 60)}m ${duration % 60}s`,
          recording_url: urlData.publicUrl,
          recording_duration_seconds: duration,
        });

        toast.success("Recording saved");
        setRecordingTime(0);
      };

      mediaRecorder.start(1000);
      setIsRecording(true);

      // Timer
      let seconds = 0;
      timerRef.current = window.setInterval(() => {
        seconds++;
        setRecordingTime(seconds);
      }, 1000);
    } catch {
      setHasRecordingPermission(false);
      toast.error("Microphone access denied. Please allow microphone access in your browser settings.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (mediaRecorderRef.current && isRecording) {
        mediaRecorderRef.current.stop();
      }
    };
  }, [isRecording]);

  const formatTime = (s: number) => `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

  const unanswered = questions.filter((q: any) => !q.is_answered).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <Stethoscope className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-semibold text-foreground">Doctor Visit Tools</h2>
      </div>

      <Tabs defaultValue="questions" className="w-full">
        <TabsList className="w-full grid grid-cols-3">
          <TabsTrigger value="questions" className="gap-1.5 text-xs">
            <HelpCircle className="h-3.5 w-3.5" />
            Questions {unanswered > 0 && <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">{unanswered}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="notes" className="gap-1.5 text-xs">
            <FileText className="h-3.5 w-3.5" />
            Visit Notes
          </TabsTrigger>
          <TabsTrigger value="record" className="gap-1.5 text-xs">
            <Mic className="h-3.5 w-3.5" />
            Record
          </TabsTrigger>
        </TabsList>

        {/* Questions Tab */}
        <TabsContent value="questions" className="space-y-3 mt-4">
          <p className="text-xs text-muted-foreground">
            Jot down questions before your appointment so you don't forget anything.
          </p>
          <div className="flex gap-2">
            <Input
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              placeholder="What should I ask about…"
              onKeyDown={(e) => e.key === "Enter" && handleAddQuestion()}
              className="text-sm"
            />
            <Button size="sm" onClick={handleAddQuestion} disabled={!newQuestion.trim()}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {questions.length === 0 && !isLoading && (
            <div className="text-center py-8 text-muted-foreground">
              <HelpCircle className="h-8 w-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm">No questions yet</p>
              <p className="text-xs">Add questions to bring to your next appointment</p>
            </div>
          )}

          <div className="space-y-2">
            {questions.map((q: any) => (
              <Card key={q.id} className={q.is_answered ? "opacity-60" : ""}>
                <CardContent className="p-3">
                  <div className="flex items-start gap-2">
                    <button
                      onClick={() => toggleAnswered.mutate({ id: q.id, is_answered: !q.is_answered })}
                      className="mt-0.5 shrink-0"
                    >
                      {q.is_answered ? (
                        <CheckCircle className="h-4.5 w-4.5 text-green-500" />
                      ) : (
                        <Circle className="h-4.5 w-4.5 text-muted-foreground" />
                      )}
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm ${q.is_answered ? "line-through text-muted-foreground" : "text-foreground"}`}>
                        {q.content}
                      </p>
                      {q.is_answered && (
                        <Textarea
                          className="mt-2 text-xs min-h-[60px]"
                          placeholder="Doctor's response / notes…"
                          defaultValue={q.answer_notes || ""}
                          onBlur={(e) => {
                            if (e.target.value !== (q.answer_notes || "")) {
                              updateNotes.mutate({ id: q.id, answer_notes: e.target.value });
                            }
                          }}
                        />
                      )}
                    </div>
                    <button onClick={() => deleteItem.mutate(q.id)} className="text-muted-foreground hover:text-destructive shrink-0">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Visit Notes Tab */}
        <TabsContent value="notes" className="space-y-3 mt-4">
          <p className="text-xs text-muted-foreground">
            Take notes during or after your visit. Capture what the doctor said while it's fresh.
          </p>
          <div className="space-y-2">
            <Textarea
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="What did the doctor say…"
              rows={4}
              className="text-sm"
            />
            <Button size="sm" onClick={handleAddNote} disabled={!newNote.trim()} className="w-full">
              <Plus className="h-4 w-4 mr-1" /> Save Note
            </Button>
          </div>

          {notes.length === 0 && !isLoading && (
            <div className="text-center py-6 text-muted-foreground">
              <FileText className="h-8 w-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm">No visit notes yet</p>
            </div>
          )}

          <div className="space-y-2">
            {notes.map((n: any) => (
              <Card key={n.id}>
                <CardContent className="p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground whitespace-pre-wrap">{n.content}</p>
                      <p className="text-[10px] text-muted-foreground mt-1">
                        {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                      </p>
                    </div>
                    <button onClick={() => deleteItem.mutate(n.id)} className="text-muted-foreground hover:text-destructive shrink-0">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Record Tab */}
        <TabsContent value="record" className="space-y-4 mt-4">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
            <p className="text-xs text-amber-200/80 leading-relaxed">
              <strong>Important:</strong> Always ask your doctor for permission before recording.
              Many providers are happy to let you record for personal reference, but consent is required.
            </p>
          </div>

          <div className="flex flex-col items-center py-6">
            {isRecording ? (
              <>
                <div className="relative">
                  <div className="absolute inset-0 rounded-full bg-destructive/20 animate-ping" />
                  <button
                    onClick={stopRecording}
                    className="relative h-20 w-20 rounded-full bg-destructive flex items-center justify-center shadow-lg"
                  >
                    <Square className="h-8 w-8 text-white" />
                  </button>
                </div>
                <p className="text-2xl font-mono text-foreground mt-4">{formatTime(recordingTime)}</p>
                <p className="text-xs text-muted-foreground mt-1">Tap to stop recording</p>
              </>
            ) : (
              <>
                <button
                  onClick={startRecording}
                  className="h-20 w-20 rounded-full bg-primary/10 border-2 border-primary/30 flex items-center justify-center hover:bg-primary/20 transition-colors"
                >
                  <Mic className="h-8 w-8 text-primary" />
                </button>
                <p className="text-sm text-foreground mt-4 font-medium">Record Visit</p>
                <p className="text-xs text-muted-foreground mt-1">With your doctor's permission</p>
              </>
            )}

            {hasRecordingPermission === false && (
              <p className="text-xs text-destructive mt-4 text-center">
                Microphone access was denied. Please enable it in your browser/phone settings.
              </p>
            )}
          </div>

          {recordings.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Past Recordings</p>
              {recordings.map((r: any) => (
                <Card key={r.id}>
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Mic className="h-4 w-4 text-primary shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm text-foreground truncate">{r.content}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {formatDistanceToNow(new Date(r.created_at), { addSuffix: true })}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {r.recording_url && (
                          <audio controls className="h-8 max-w-[140px]">
                            <source src={r.recording_url} type="audio/webm" />
                          </audio>
                        )}
                        <button onClick={() => deleteItem.mutate(r.id)} className="text-muted-foreground hover:text-destructive">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
