import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {MatButton} from '@angular/material/button';
import {MatIcon} from '@angular/material/icon';
import {MatFormField, MatInput, MatLabel} from '@angular/material/input';
import {MatPaginator} from '@angular/material/paginator';
import {MatSort} from '@angular/material/sort';
import {
  MatCell,
  MatCellDef,
  MatColumnDef,
  MatHeaderCell,
  MatHeaderCellDef,
  MatHeaderRow,
  MatHeaderRowDef,
  MatNoDataRow,
  MatRow,
  MatRowDef,
  MatTable
} from '@angular/material/table';
import {ActionMixComponent} from '../action-mix/action-mix.component';
import {ActionsByDayComponent} from '../actions-by-day/actions-by-day.component';
import {ActionsByMonthComponent} from '../actions-by-month/actions-by-month.component';
import {ActivityByUserComponent} from '../activity-by-user/activity-by-user.component';
import {ActivityHeatmapComponent} from '../activity-heatmap/activity-heatmap.component';
import {AllActivitiesModule} from '../all-activities/all-activities.module';
import {BehaviorInsightsComponent} from '../behavior-insights/behavior-insights.component';
import {EvolutionComponent} from '../evolution/evolution.component';
import {NetworkInsightsComponent} from '../network-insights/network-insights.component';
import {PathExplorerComponent} from '../path-explorer/path-explorer.component';
import {ReppetedActionTypeModule} from '../reppeted-action-type/reppeted-action-type.module';
import {ReppetedActionModule} from '../reppeted-action/reppeted-action.module';
import {RushHoursModule} from '../rush-hours/rush-hours.module';
import {TopAgentsComponent} from '../top-agents/top-agents.component';
import {TopPathsComponent} from '../top-paths/top-paths.component';
import {DashboardRoutingModule} from './dashboard-routing.module';
import {DashboardComponent} from './dashboard.component';

@NgModule({
  imports: [
    CommonModule,
    DashboardRoutingModule,
    AllActivitiesModule,
    ReppetedActionModule,
    RushHoursModule,
    MatIcon,
    MatButton,
    ReppetedActionTypeModule,
    MatTable,
    MatSort,
    MatPaginator,
    MatColumnDef,
    MatHeaderCell,
    MatHeaderCellDef,
    MatCell,
    MatCellDef,
    MatHeaderRow,
    MatHeaderRowDef,
    MatRow,
    MatRowDef,
    MatNoDataRow,
    MatInput,
    MatLabel,
    MatFormField
  ],
  exports: [DashboardComponent],
  declarations: [
    DashboardComponent,
    EvolutionComponent,
    ActivityByUserComponent,
    ActionsByMonthComponent,
    ActionsByDayComponent,
    TopAgentsComponent,
    ActivityHeatmapComponent,
    TopPathsComponent,
    ActionMixComponent,
    PathExplorerComponent,
    NetworkInsightsComponent,
    BehaviorInsightsComponent
  ]
})
export class DashboardModule {
}
