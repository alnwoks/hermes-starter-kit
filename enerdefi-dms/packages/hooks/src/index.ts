import { useEffect, useState } from "react";

// ============================================================================
// Types
// ============================================================================

export interface DocumentSummary {
	id: string;
	fileName: string;
	mimeType: string;
	sizeBytes: number;
	dataRoomTier: number;
	category: string;
	processingStatus: string;
	verificationStatus: string;
}

export interface HealthStatus {
	status: string;
	timestamp: string;
}

// ============================================================================
// Pure data functions (testable with an injected fetch implementation)
// ============================================================================

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export async function fetchProjectDocuments(
	fetchImpl: typeof fetch,
	projectId: string,
): Promise<DocumentSummary[]> {
	const response = await fetchImpl(
		`${API_BASE_URL}/projects/${projectId}/documents`,
	);
	if (!response.ok) {
		throw new Error(`Failed to fetch documents: ${response.status}`);
	}
	const body = (await response.json()) as {
		success: boolean;
		data?: DocumentSummary[];
	};
	if (!body.success || !body.data) {
		throw new Error("Unexpected API response shape");
	}
	return body.data;
}

export async function checkHealth(
	fetchImpl: typeof fetch,
): Promise<HealthStatus> {
	const response = await fetchImpl(`${API_BASE_URL}/healthz`);
	if (!response.ok) {
		throw new Error(`Health check failed: ${response.status}`);
	}
	return (await response.json()) as HealthStatus;
}

// ============================================================================
// React hooks
// ============================================================================

export function useDocuments(
	projectId: string,
	fetchImpl: typeof fetch = fetch,
): {
	documents: DocumentSummary[];
	error: string | null;
	loading: boolean;
} {
	const [documents, setDocuments] = useState<DocumentSummary[]>([]);
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState<boolean>(true);

	useEffect(() => {
		let cancelled = false;
		setLoading(true);
		setError(null);
		fetchProjectDocuments(fetchImpl, projectId)
			.then((docs) => {
				if (!cancelled) {
					setDocuments(docs);
					setLoading(false);
				}
			})
			.catch((err: unknown) => {
				if (!cancelled) {
					setError(err instanceof Error ? err.message : String(err));
					setLoading(false);
				}
			});
		return () => {
			cancelled = true;
		};
	}, [projectId, fetchImpl]);

	return { documents, error, loading };
}

export function useHealthStatus(fetchImpl: typeof fetch = fetch): {
	status: HealthStatus | null;
	error: string | null;
	loading: boolean;
} {
	const [status, setStatus] = useState<HealthStatus | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState<boolean>(true);

	useEffect(() => {
		let cancelled = false;
		setLoading(true);
		setError(null);
		checkHealth(fetchImpl)
			.then((s) => {
				if (!cancelled) {
					setStatus(s);
					setLoading(false);
				}
			})
			.catch((err: unknown) => {
				if (!cancelled) {
					setError(err instanceof Error ? err.message : String(err));
					setLoading(false);
				}
			});
		return () => {
			cancelled = true;
		};
	}, [fetchImpl]);

	return { status, error, loading };
}
