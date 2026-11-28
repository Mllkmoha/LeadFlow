import { ChevronRight } from "lucide-react";

import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { PageTransition } from "@/components/layout/page-transition";
import { gradientFor } from "@/lib/avatar";

import { ContactsFilters } from "./contacts-filters";
import { ContactsPagination } from "./contacts-pagination";
import { getPagination } from "@/lib/pagination";
import { ContactStatus, Prisma } from "@/../generated/prisma/client";

const statusDots: Record<string, string> = {
  NEW: "bg-[var(--stage-new)]",
  CONTACTED: "bg-[var(--stage-contacted)]",
  INTERESTED: "bg-[var(--stage-interested)]",
  CONVERTED: "bg-[var(--stage-converted)]",
};

type ContactsPageProps = {
  searchParams: Promise<{
    search?: string;
    status?: string;
    page?: string;
  }>;
};

export default async function ContactsPage({
  searchParams,
}: ContactsPageProps) {
  const session = await auth();
  const { search, status, page } = await searchParams;

  if (!session?.user?.id) {
    return null;
  }

  const validStatuses = Object.values(ContactStatus);
  const selectedStatus = validStatuses.find(
    (validStatus) => validStatus === status,
  );

  const where: Prisma.ContactWhereInput = {
    userId: session.user.id,

    ...(search?.trim()
      ? {
          AND: search
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .map((term) => ({
              OR: [
                { firstName: { contains: term, mode: "insensitive" } },
                { lastName: { contains: term, mode: "insensitive" } },
                { email: { contains: term, mode: "insensitive" } },
                { company: { contains: term, mode: "insensitive" } },
              ],
            })),
        }
      : {}),

    ...(selectedStatus ? { status: selectedStatus } : {}),
  };

  const totalContacts = await prisma.contact.count({ where });

  const pagination = getPagination(totalContacts, Number(page ?? 1), 12);

  const contacts = await prisma.contact.findMany({
    where,
    orderBy: {
      createdAt: "desc",
    },
    skip: pagination.skip,
    take: pagination.take,
  });

  return (
    <PageTransition>
      <div className="space-y-4 sm:space-y-6">
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 text-sm text-muted-foreground sm:text-base">
            Manage your customer relationships.
          </p>

          <Link
            href="/contacts/new"
            className="inline-flex min-h-11 shrink-0 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Add contact
          </Link>
        </div>

        <ContactsFilters />

        <div className="overflow-hidden rounded-xl border bg-card">
          {contacts.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-muted">
                <span className="text-xl">?</span>
              </div>

              <h2 className="mt-4 text-lg font-semibold">
                {search || status ? "No matching contacts" : "No contacts yet"}
              </h2>

              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                {search || status
                  ? "Try changing your search or filters."
                  : "Add your first contact to start managing your relationships."}
              </p>

              {!search && !status && (
                <Link
                  href="/contacts/new"
                  className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
                >
                  Create your first contact
                </Link>
              )}
            </div>
          ) : (
            <div className="divide-y">
              {contacts.map((contact) => {
                const initials =
                  `${contact.firstName[0] ?? ""}${contact.lastName[0] ?? ""}`.toUpperCase();

                const statusStyles: Record<string, string> = {
                  NEW: "bg-[var(--stage-new-tint)] text-[var(--stage-new)]",
                  CONTACTED:
                    "bg-[var(--stage-contacted-tint)] text-[var(--stage-contacted)]",
                  INTERESTED:
                    "bg-[var(--stage-interested-tint)] text-[var(--stage-interested)]",
                  CONVERTED:
                    "bg-[var(--stage-converted-tint)] text-[var(--stage-converted)]",
                };

                return (
                  <div
                    key={contact.id}
                    className="group relative flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-muted/50 sm:gap-4 sm:px-5"
                  >
                    <div
                      className={`flex size-11 shrink-0 items-center justify-center rounded-full bg-linear-to-br ${gradientFor(contact.id)} text-sm font-semibold text-white shadow-sm ring-2 ring-background`}
                    >
                      {initials}
                    </div>

                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/contacts/${contact.id}`}
                        className="block truncate font-medium after:absolute after:inset-0"
                      >
                        {contact.firstName} {contact.lastName}
                      </Link>

                      <p className="truncate text-sm text-muted-foreground">
                        {contact.email}
                      </p>

                      {contact.company && (
                        <p className="truncate text-xs text-muted-foreground/70">
                          {contact.company}
                        </p>
                      )}
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                        statusStyles[contact.status] ??
                        "bg-muted text-muted-foreground"
                      }`}
                    >
                      <span
                        className={`size-1.5 rounded-full ${statusDots[contact.status] ?? "bg-muted-foreground"}`}
                      />
                      {contact.status.charAt(0) +
                        contact.status.slice(1).toLowerCase()}
                    </span>

                    <ChevronRight
                      className="hidden size-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 sm:block"
                      aria-hidden="true"
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
        {totalContacts > 12 && (
          <ContactsPagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={totalContacts}
            search={search}
            status={selectedStatus}
          />
        )}
      </div>
    </PageTransition>
  );
}
