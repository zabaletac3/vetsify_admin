import { api } from "@/core/api/api";
import {
  OwnerApiResponse,
  OwnerQueryParams,
  OwnerSummaryResponse,
  Owner,
} from "@/types/owner";

const ownerRepository = api.injectEndpoints({
  endpoints: (builder) => ({
    getOwners: builder.query<OwnerApiResponse, OwnerQueryParams>({
      query: (params) => {
        const filteredParams = Object.entries(params)
          .filter(
            ([, value]) =>
              value !== undefined && value !== null && value !== "",
          )
          .reduce((acc, [key, value]) => ({ ...acc, [key]: value }), {});

        return {
          url: "/owners",
          params: filteredParams,
        };
      },
      providesTags: ["Owners"],
    }),
    getOwnerSummary: builder.query<OwnerSummaryResponse, void>({
      query: () => "/owners/summary",
      providesTags: ["OwnerSummary"],
    }),
    getOwnerById: builder.query<
      { data: Owner; success: boolean },
      { id: string }
    >({
      query: ({ id }) => `/owners/${id}`,
      providesTags: ["OwnerById"],
    }),
    updateOwner: builder.mutation<Owner, { id: string; data: Partial<Owner> }>({
      query: ({ id, data }) => ({
        url: `/owners/${id}`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: ["OwnerById", "Owners"],
    }),
  }),
});

export const {
  useGetOwnersQuery,
  useGetOwnerSummaryQuery,
  useGetOwnerByIdQuery,
  useUpdateOwnerMutation,
} = ownerRepository;
