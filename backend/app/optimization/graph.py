from datetime import timedelta

import networkx as nx

from app.conflict_engine.rules import work_category
from app.conflict_engine.models import WorkOrder


def build_dependency_graph(
    work_orders: list[WorkOrder],
    dependencies: list[tuple[str, str]],
) -> tuple[nx.DiGraph, list[list[str]]]:
    graph = nx.DiGraph()
    graph.add_nodes_from(order.work_order_id for order in work_orders)

    for underground in work_orders:
        if work_category(underground.work_type) != "underground":
            continue
        underground_segments = set(underground.location.road_segment_ids)
        for surface in work_orders:
            if (
                work_category(surface.work_type) == "surface"
                and underground_segments.intersection(surface.location.road_segment_ids)
                and underground.schedule.start_date
                <= surface.schedule.end_date + timedelta(days=180)
            ):
                graph.add_edge(underground.work_order_id, surface.work_order_id)

    graph.add_edges_from(dependencies)
    cycles = []
    for cycle in nx.simple_cycles(graph):
        first_node = min(range(len(cycle)), key=cycle.__getitem__)
        cycles.append(cycle[first_node:] + cycle[:first_node])
    cycles.sort()
    return graph, cycles
